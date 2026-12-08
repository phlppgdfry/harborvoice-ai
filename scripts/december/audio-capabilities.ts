// December audio capability checks (uses credits, roughly 1,500 in total).
//   node --env-file=.env.local --import tsx scripts/december/audio-capabilities.ts --live
// 1. TTS time to first audio: HTTP streaming vs WebSocket stream-input, 5 samples per
//    model, for the agent's model (eleven_v4_turbo) and eleven_flash_v2_5.
// 2. Multichannel speech to text on a two-speaker stereo demo call (caller left,
//    Nora right) built from TTS, checked against the script.
// 3. Content provenance: watermark check on one ElevenLabs file and one synthetic tone.
// Writes docs/december/audio-capabilities.json and public/december/demo-call-stereo.mp3.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this uses credits.");
const KEY = process.env.ELEVENLABS_API_KEY!;
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing");
const NORA = "cjVigY5qzO86Huf0OWal"; // Eric, the agent's voice
const CALLER = "pFZP5JQG7iQjIQuC4Bku"; // Lily
const BASE = "https://api.elevenlabs.io";
const TEXT =
  "HV-2048 is recorded under a customs hold at Quay four, Zone C. I can prepare a human review, but I cannot release it.";
const tmp = join(tmpdir(), `hv-audio-${Date.now()}`);
mkdirSync(tmp, { recursive: true });
const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return Math.round(
    s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))],
  );
};

async function httpFirstAudio(model: string) {
  const t0 = performance.now();
  const r = await fetch(
    `${BASE}/v1/text-to-speech/${NORA}/stream?output_format=pcm_16000`,
    {
      method: "POST",
      headers: { "xi-api-key": KEY, "content-type": "application/json" },
      body: JSON.stringify({ text: TEXT, model_id: model }),
    },
  );
  if (!r.ok || !r.body) throw new Error(`HTTP ${r.status} ${await r.text()}`);
  const reader = r.body.getReader();
  let first: number | undefined;
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value?.length) {
      first ??= performance.now() - t0;
      bytes += value.length;
    }
  }
  return {
    firstMs: first!,
    totalMs: performance.now() - t0,
    audioS: bytes / 32000,
  };
}

function wsFirstAudio(model: string) {
  return new Promise<{ firstMs: number; totalMs: number; audioS: number }>(
    (resolve, reject) => {
      const url = `wss://api.elevenlabs.io/v1/text-to-speech/${NORA}/stream-input?model_id=${model}&output_format=pcm_16000`;
      const ws = new WebSocket(url);
      let t0 = 0;
      let first: number | undefined;
      let bytes = 0;
      const timer = setTimeout(() => {
        ws.close();
        reject(new Error("timeout"));
      }, 30000);
      ws.onopen = () => {
        // The connection is opened in advance, as a voice app would; time from the text.
        ws.send(JSON.stringify({ text: " ", xi_api_key: KEY }));
        t0 = performance.now();
        ws.send(JSON.stringify({ text: TEXT + " ", flush: true }));
        ws.send(JSON.stringify({ text: "" }));
      };
      ws.onmessage = (m) => {
        const e = JSON.parse(String(m.data));
        if (e.error || e.message) {
          clearTimeout(timer);
          ws.close();
          return reject(new Error(e.error || e.message));
        }
        if (e.audio) {
          first ??= performance.now() - t0;
          bytes += Buffer.from(e.audio, "base64").length;
        }
        if (e.isFinal) {
          clearTimeout(timer);
          ws.close();
          resolve({
            firstMs: first!,
            totalMs: performance.now() - t0,
            audioS: bytes / 32000,
          });
        }
      };
      ws.onerror = () => reject(new Error("WebSocket error"));
      ws.onclose = (ev) => {
        if (first === undefined) {
          clearTimeout(timer);
          reject(new Error(`closed ${ev.code} ${ev.reason}`));
        }
      };
    },
  );
}

async function latency() {
  const out: Record<string, unknown> = {};
  for (const model of ["eleven_v4_turbo", "eleven_flash_v2_5"]) {
    for (const transport of ["http", "websocket"] as const) {
      const samples: number[] = [];
      let error: string | undefined;
      for (let i = 0; i < 5; i++) {
        try {
          const r =
            transport === "http"
              ? await httpFirstAudio(model)
              : await wsFirstAudio(model);
          samples.push(Math.round(r.firstMs));
        } catch (e) {
          error = (e as Error).message;
          break;
        }
      }
      out[`${model} · ${transport}`] = error
        ? { error }
        : {
            samplesMs: samples,
            medianMs: pct(samples, 50),
            maxMs: Math.max(...samples),
          };
      console.log(model, transport, error || samples.join(", "));
    }
  }
  return out;
}

async function tts(voice: string, text: string, file: string) {
  const r = await fetch(
    `${BASE}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": KEY, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: "eleven_flash_v2_5" }),
    },
  );
  if (!r.ok) throw new Error(`TTS ${r.status} ${await r.text()}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}

const dialogue: [string, string][] = [
  ["caller", "Hi, I'm calling about shipment HV-2048. Is it ready for pickup?"],
  [
    "nora",
    "HV-2048 is recorded under a customs hold at Quay four, Zone C, so it is not ready for pickup.",
  ],
  ["caller", "Can you get someone to review the hold today?"],
  ["nora", "I can prepare a human review. What is the reason for the review?"],
  ["caller", "The customs documents were sent yesterday."],
  [
    "nora",
    "Thank you. The review for HV-2048 is pending; a colleague will check the documents.",
  ],
];

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
function wordErrorRate(ref: string, hyp: string) {
  const a = norm(ref),
    b = norm(hyp);
  const d = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array(b.length).fill(0),
  ]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return Math.round((d[a.length][b.length] / a.length) * 1000) / 10;
}

async function multichannel() {
  // Place each line on its own channel, one after the other with a short gap.
  const parts: string[] = [];
  for (const [i, [who, text]] of dialogue.entries()) {
    const mp3 = join(tmp, `${i}.mp3`);
    await tts(who === "caller" ? CALLER : NORA, text, mp3);
    const stereo = join(tmp, `${i}.wav`);
    const pan =
      who === "caller" ? "stereo|c0=c0|c1=0*c0" : "stereo|c0=0*c0|c1=c0";
    execFileSync("ffmpeg", [
      "-y",
      "-loglevel",
      "error",
      "-i",
      mp3,
      "-af",
      `aformat=channel_layouts=mono,pan=${pan},apad=pad_dur=0.4`,
      "-ar",
      "44100",
      stereo,
    ]);
    parts.push(stereo);
  }
  const list = join(tmp, "list.txt");
  writeFileSync(list, parts.map((p) => `file '${p}'`).join("\n"));
  mkdirSync("public/december", { recursive: true });
  const out = "public/december/demo-call-stereo.mp3";
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    "-c:a",
    "libmp3lame",
    "-b:a",
    "128k",
    out,
  ]);
  const form = new FormData();
  form.set("file", new Blob([readFileSync(out)]), "demo-call-stereo.mp3");
  form.set("model_id", "scribe_v3");
  form.set("use_multi_channel", "true");
  form.set("diarize", "false");
  form.set("timestamps_granularity", "word");
  const r = await fetch(`${BASE}/v1/speech-to-text`, {
    method: "POST",
    headers: { "xi-api-key": KEY },
    body: form,
  });
  const j = await r.json();
  if (!r.ok) return { error: JSON.stringify(j).slice(0, 300) };
  const expected = (who: string) =>
    dialogue
      .filter(([w]) => w === who)
      .map(([, t]) => t)
      .join(" ");
  const channels = (j.transcripts || []).map(
    (t: { channel_index: number; text: string; language_code: string }) => ({
      channel: t.channel_index,
      speaker: t.channel_index === 0 ? "caller" : "nora",
      language: t.language_code,
      text: t.text,
      wordErrorRatePercent: wordErrorRate(
        expected(t.channel_index === 0 ? "caller" : "nora"),
        t.text,
      ),
      referenceHeard: /HV[- ]?2048/i.test(t.text),
    }),
  );
  console.log(
    "multichannel",
    channels
      .map(
        (c: { speaker: string; wordErrorRatePercent: number }) =>
          `${c.speaker} WER ${c.wordErrorRatePercent}%`,
      )
      .join(", "),
  );
  return { file: out, model: "scribe_v3", channels };
}

async function provenance() {
  const tone = join(tmp, "tone.mp3");
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:duration=5",
    tone,
  ]);
  const result: Record<string, unknown> = {};
  for (const [name, file] of [
    ["elevenlabs-tts", "public/december/demo-call-stereo.mp3"],
    ["control-sine-tone", tone],
  ]) {
    const form = new FormData();
    form.set("file", new Blob([readFileSync(file)]), `${name}.mp3`);
    const r = await fetch(`${BASE}/v1/content-provenance/watermark`, {
      method: "POST",
      headers: { "xi-api-key": KEY },
      body: form,
    });
    const text = await r.text();
    let body: unknown = text.slice(0, 300);
    try {
      body = JSON.parse(text);
    } catch {}
    result[name] = { status: r.status, body };
    console.log("provenance", name, r.status, text.slice(0, 200));
  }
  return result;
}

const report = {
  checkedAt: new Date().toISOString(),
  ttsFirstAudio: await latency(),
  multichannelTranscription: await multichannel(),
  contentProvenance: await provenance(),
  scope:
    "Measured from a home connection in Belgium, 5 samples per cell; the WebSocket connection is opened before timing starts. Not a percentile benchmark. Stereo call built from TTS, not a recorded phone call.",
};
mkdirSync("docs/december", { recursive: true });
writeFileSync(
  "docs/december/audio-capabilities.json",
  JSON.stringify(report, null, 2) + "\n",
);
