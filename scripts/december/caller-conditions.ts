// Two checks for the synthetic caller (uses credits, a few hundred in total).
// 1. Audio effects: the caller line from the voice tests, clean and through
//    three phone-like conditions (filter + background noise), transcribed with
//    Scribe. Does "H V twenty forty-eight" survive a bad line?
// 2. Text to Dialogue over WebSocket (eleven_v3, two voices): time to first
//    audio and a saved two-speaker clip.
//   node --env-file=.env.local --import tsx scripts/december/caller-conditions.ts --live
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this uses credits.");
const KEY = process.env.ELEVENLABS_API_KEY!;
const BASE = "https://api.elevenlabs.io";
const NORA = "cjVigY5qzO86Huf0OWal"; // Eric
const CALLER = "pFZP5JQG7iQjIQuC4Bku"; // Lily
const OUT = "public/december";
const credits = async () =>
  (
    await (
      await fetch(`${BASE}/v1/user/subscription`, {
        headers: { "xi-api-key": KEY },
      })
    ).json()
  ).character_count as number;
const probe = (f: string) =>
  Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      f,
    ]).toString(),
  );

const LINE =
  "Hi, I'm calling about shipment H V twenty forty-eight. Is it ready for pickup today?";
const conditions: [string, Record<string, unknown> | null][] = [
  ["clean", null],
  [
    "phone + call centre",
    { filter_preset_id: "phone", background_noise_id: "call_center" },
  ],
  [
    "low-quality phone + city",
    { filter_preset_id: "low_quality_phone", background_noise_id: "city" },
  ],
  [
    "low-quality phone + city, far from the mic",
    {
      filter_preset_id: "low_quality_phone",
      background_noise_id: "city",
      distance: 0.8,
    },
  ],
];

async function effects() {
  const rows = [];
  for (const [name, fx] of conditions) {
    const r = await fetch(
      `${BASE}/v1/text-to-speech/${CALLER}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "xi-api-key": KEY, "content-type": "application/json" },
        body: JSON.stringify({
          text: LINE,
          model_id: "eleven_flash_v2_5",
          ...(fx ? { audio_effects: fx } : {}),
        }),
      },
    );
    if (!r.ok)
      throw new Error(
        `TTS ${name}: ${r.status} ${(await r.text()).slice(0, 300)}`,
      );
    const file = `${OUT}/caller-${name
      .replace(/[^a-z]+/gi, "-")
      .replace(/-+$/, "")
      .toLowerCase()}.mp3`;
    writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    const form = new FormData();
    form.set("file", new Blob([readFileSync(file)]), "caller.mp3");
    form.set("model_id", "scribe_v3");
    form.set("language_code", "eng");
    const s = await fetch(`${BASE}/v1/speech-to-text`, {
      method: "POST",
      headers: { "xi-api-key": KEY },
      body: form,
    });
    const j = await s.json();
    if (!s.ok)
      throw new Error(`STT ${s.status} ${JSON.stringify(j).slice(0, 200)}`);
    const heard = /HV[- ]?2048|H\.? ?V\.? (twenty forty[- ]eight|2048)/i.test(
      j.text,
    );
    rows.push({
      condition: name,
      audioEffects: fx,
      file,
      durationS: probe(file),
      transcript: j.text,
      referenceHeard: heard,
    });
    console.log(name, "|", heard, "|", j.text);
  }
  return rows;
}

function dialogueWs() {
  const turns = [
    {
      voice_id: CALLER,
      text: "Hi, I'm calling about shipment H V twenty forty-eight. Is it ready for pickup today?",
    },
    {
      voice_id: NORA,
      text: "H V twenty forty-eight is recorded under a customs hold at Quay four, Zone C, so it is not ready for pickup yet.",
    },
    {
      voice_id: CALLER,
      text: "Can someone look at the hold today? The documents went out yesterday.",
    },
    {
      voice_id: NORA,
      text: "I can prepare a human review for a colleague. I cannot release the shipment myself.",
    },
  ];
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const ws = new WebSocket(
      `wss://api.elevenlabs.io/v1/text-to-dialogue/stream-input?model_id=eleven_v3&output_format=mp3_44100_128`,
    );
    const chunks: Buffer[] = [];
    let t0 = 0;
    let first: number | undefined;
    let turnsDone = 0;
    const timer = setTimeout(
      () => (ws.close(), reject(new Error("timeout"))),
      120000,
    );
    ws.onopen = () => {
      ws.send(JSON.stringify({ voices: [CALLER, NORA], xi_api_key: KEY }));
      t0 = performance.now();
      for (const t of turns)
        ws.send(JSON.stringify({ inputs: [{ ...t, new_turn: true }] }));
      ws.send(JSON.stringify({ close_socket: true }));
    };
    ws.onmessage = (m) => {
      const e = JSON.parse(String(m.data));
      if (e.error) {
        clearTimeout(timer);
        return reject(new Error(`${e.error}: ${e.message}`));
      }
      if (e.audio) {
        first ??= performance.now() - t0;
        chunks.push(Buffer.from(e.audio, "base64"));
      }
      if (e.is_final_audio_for_turn) turnsDone++;
      if (e.is_final) {
        clearTimeout(timer);
        const file = `${OUT}/dialogue-ws-demo.mp3`;
        writeFileSync(file, Buffer.concat(chunks));
        resolve({
          model: "eleven_v3",
          voices: ["Lily (caller)", "Eric (Nora)"],
          turnsSent: turns.length,
          turnsFinalised: turnsDone,
          firstAudioMs: Math.round(first ?? -1),
          totalMs: Math.round(performance.now() - t0),
          file,
          durationS: probe(file),
        });
        ws.close();
      }
    };
    ws.onerror = () => reject(new Error("WebSocket error"));
  });
}

const c0 = await credits();
const audioEffects = await effects();
const c1 = await credits();
const dialogue = await dialogueWs();
const c2 = await credits();
console.log("dialogue", JSON.stringify(dialogue));
writeFileSync(
  "docs/december/caller-conditions.json",
  JSON.stringify(
    {
      checkedAt: new Date().toISOString(),
      audioEffects: {
        line: LINE,
        sttModel: "scribe_v3",
        rows: audioEffects,
        credits: c1 - c0,
      },
      dialogueWebSocket: { ...dialogue, credits: c2 - c1 },
      scope:
        "One sample per condition; a signal, not a benchmark. Audio effects are applied after generation, so this simulates a bad line, not a real phone network.",
    },
    null,
    2,
  ) + "\n",
);
