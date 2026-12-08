// December creative checks (uses credits; read the balance first).
//   node --env-file=.env.local --import tsx scripts/december/creative.ts --live [music] [sfx] [remix]
// music: repair Northern Lights (slow ~6 s fade-in) by uploading it, replacing the
//        start with a short full-level intro (inpainting) and adding an outro (extension).
// sfx:   three terminal sounds with SFX v3 (eleven_text_to_sound_v3), one looping.
// remix: remix the account's own "HarborVoice · Dutch Training 1" voice into a
//        Flemish variant; previews only, nothing is saved as a new voice.
// Writes public/december/* and merges results into docs/december/creative.json.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this uses credits.");
const KEY = process.env.ELEVENLABS_API_KEY!;
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing");
const BASE = "https://api.elevenlabs.io";
const OUT = "public/december";
const REPORT = "docs/december/creative.json";
mkdirSync(OUT, { recursive: true });
const report: Record<string, unknown> = existsSync(REPORT)
  ? JSON.parse(readFileSync(REPORT, "utf8"))
  : {};
const steps = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const want = (s: string) => steps.length === 0 || steps.includes(s);

async function credits() {
  const r = await fetch(`${BASE}/v1/user/subscription`, {
    headers: { "xi-api-key": KEY },
  });
  return (await r.json()).character_count as number;
}
async function post(path: string, body: unknown, accept = "application/json") {
  const r = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "content-type": "application/json", accept },
    body: JSON.stringify(body),
  });
  if (!r.ok)
    throw new Error(
      `${path}: HTTP ${r.status} ${(await r.text()).slice(0, 400)}`,
    );
  return r;
}
const probe = (file: string) =>
  Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      file,
    ]).toString(),
  );
function loudness(file: string) {
  const r = execFileSync("sh", [
    "-c",
    `ffmpeg -hide_banner -i "${file}" -af ebur128 -f null - 2>&1 || true`,
  ]).toString();
  const m = /I:\s+(-?[\d.]+) LUFS/g;
  let last: RegExpExecArray | null = null,
    x: RegExpExecArray | null;
  while ((x = m.exec(r))) last = x;
  return last ? Number(last[1]) : null;
}

// Every stretch below -40 dB longer than 0.3 s, as [start, end] in seconds.
function silences(file: string) {
  const r = execFileSync("sh", [
    "-c",
    `ffmpeg -hide_banner -i "${file}" -af silencedetect=noise=-40dB:d=0.3 -f null - 2>&1 || true`,
  ]).toString();
  const starts = [...r.matchAll(/silence_start: (-?[\d.]+)/g)].map(
    (m) => +m[1],
  );
  const ends = [...r.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  return starts.map((s, i) => [Math.max(0, s), ends[i] ?? NaN]);
}

// Attempt 1 (4 s generated intro + original from 1.5 s) made the start quieter: the
// original fades in over ~6 s. Attempt 2 kept the original to 60.0 s, which carried its
// silent last 0.7 s into the middle, so a 1 s gap sat before the outro. Attempt 3 ended
// at 59.2 s, but the original fades out from ~56 s (-22 to -74 dBFS), so the music still
// dipped to -59 dBFS before the outro came in. Attempt 4: a 3 s full-level intro, the
// original from 5.5 s to 56.0 s (before its fade-out), then a 12 s outro.
async function music() {
  const src = "public/recognition/northern-lights.mp3";
  const before = {
    durationS: probe(src),
    silencesS: silences(src),
    lufs: loudness(src),
  };
  const c0 = await credits();
  let songId = (report.music as { songId?: string } | undefined)?.songId;
  if (!songId) {
    const form = new FormData();
    form.set("file", new Blob([readFileSync(src)]), "northern-lights.mp3");
    form.set("extract_composition_plan", "music_v2_5");
    const up = await fetch(`${BASE}/v1/music/upload`, {
      method: "POST",
      headers: { "xi-api-key": KEY },
      body: form,
    });
    if (!up.ok)
      throw new Error(
        `upload: HTTP ${up.status} ${(await up.text()).slice(0, 400)}`,
      );
    songId = (await up.json()).song_id as string;
  }
  const styles = [
    "ambient electronic",
    "warm analog pads",
    "slow pulse",
    "nordic, spacious",
  ];
  const plan = {
    chunks: [
      {
        text: "[Intro]",
        duration_ms: 3000,
        positive_styles: [
          ...styles,
          "starts immediately at full level",
          "pads and pulse audible from the first beat",
          "no fade-in",
        ],
        negative_styles: ["silence", "fade in", "quiet start", "vocals"],
        context_adherence: "high",
      },
      { song_id: songId, range: { start_ms: 5500, end_ms: 56000 } },
      {
        text: "[Outro]",
        duration_ms: 12000,
        positive_styles: [...styles, "gentle fade out", "resolving chord"],
        negative_styles: ["vocals", "abrupt ending"],
        context_adherence: "high",
      },
    ],
  };
  const r = await post(
    "/v1/music?output_format=mp3_44100_128",
    { composition_plan: plan, model_id: "music_v2_5" },
    "audio/mpeg",
  );
  const file = `${OUT}/northern-lights-repaired.mp3`;
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  const c1 = await credits();
  const after = {
    durationS: probe(file),
    silencesS: silences(file),
    lufs: loudness(file),
  };
  report.music = {
    source: src,
    songId,
    attempt: 4,
    plan,
    before,
    after,
    file,
    credits: c1 - c0,
    note: "Only the first and last silence may remain (start under 1 s, the outro's fade). Listening check still needed before any publication.",
  };
  console.log("music", JSON.stringify({ before, after, credits: c1 - c0 }));
}

async function sfx() {
  const sounds = [
    {
      name: "harbour-ambience-loop",
      text: "Calm container port at night: distant ship engine hum, gentle water against the quay, faint crane motors, seagull far away",
      duration_seconds: 10,
      loop: true,
    },
    {
      name: "gate-barrier",
      text: "Automatic truck gate barrier at a port terminal: short confirmation beep, motor whir, barrier arm lifting and stopping with a soft clunk",
      duration_seconds: 4,
      loop: false,
    },
    {
      name: "ship-horn",
      text: "Large ro-ro cargo ship horn, one long deep blast across open water, natural echo, no music",
      duration_seconds: 6,
      loop: false,
    },
  ];
  const results = [];
  for (const s of sounds) {
    const c0 = await credits();
    const r = await post(
      "/v1/sound-generation?output_format=mp3_44100_128",
      {
        text: s.text,
        duration_seconds: s.duration_seconds,
        loop: s.loop,
        model_id: "eleven_text_to_sound_v3",
        prompt_influence: 0.5,
      },
      "audio/mpeg",
    );
    const file = `${OUT}/sfx-${s.name}.mp3`;
    writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    const c1 = await credits();
    results.push({
      ...s,
      model: "eleven_text_to_sound_v3",
      file,
      durationS: probe(file),
      lufs: loudness(file),
      credits: c1 - c0,
    });
    console.log("sfx", s.name, probe(file).toFixed(2), "s", c1 - c0, "credits");
  }
  report.soundEffects = results;
}

async function remix() {
  const voiceId = "ZUpnQ45ABkkc2OcDuVHI"; // HarborVoice · Dutch Training 1 (generated, owned)
  const text =
    "Goeiedag, u spreekt met de terminalassistent. Geef mij gerust het exacte referentienummer van uw zending, bijvoorbeeld H V twintig achtenveertig, dan kijk ik de geregistreerde status voor u na.";
  const c0 = await credits();
  const r = await post(`/v1/text-to-voice/${voiceId}/remix`, {
    voice_description:
      "Same speaker, but with a natural Flemish (Belgian Dutch) accent, slightly slower and calmer, like a clear port dispatcher on the phone.",
    text,
  });
  const j = await r.json();
  const c1 = await credits();
  const previews = (j.previews || []).map(
    (
      p: {
        generated_voice_id: string;
        audio_base_64: string;
        duration_secs?: number;
      },
      i: number,
    ) => {
      const file = `${OUT}/remix-flemish-preview-${i + 1}.mp3`;
      writeFileSync(file, Buffer.from(p.audio_base_64, "base64"));
      return {
        generatedVoiceId: p.generated_voice_id,
        file,
        durationS: probe(file),
      };
    },
  );
  report.voiceRemix = {
    sourceVoice: `${voiceId} (HarborVoice · Dutch Training 1)`,
    text,
    previews,
    credits: c1 - c0,
    saved: false,
    note: "Previews only; a preview becomes a voice only after POST /v1/text-to-voice and a listening check.",
  };
  console.log("remix", previews.length, "previews", c1 - c0, "credits");
}

report.checkedAt = new Date().toISOString();
if (want("music")) await music();
if (want("sfx")) await sfx();
if (want("remix")) await remix();
writeFileSync(REPORT, JSON.stringify(report, null, 2) + "\n");
