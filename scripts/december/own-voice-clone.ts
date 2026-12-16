// Instant Voice Clone of the owner's own voice (prepared 16 Dec 2026).
// The owner records 1–3 minutes of their own speech (reading script:
// docs/december/own-voice-reading-script.md), then runs:
//   node --env-file=.env.local --import tsx scripts/december/own-voice-clone.ts --live <file1> [file2 ...]
// Only clone a voice that is your own. The script:
//   1. checks each file locally (ffprobe: duration, audio stream) — 0 credits
//   2. creates the IVC voice "Philippe Godfroy (own voice, IVC)" with background-noise removal
//   3. synthesises one Dutch and one English check sentence with eleven_v4_turbo
//   4. transcribes both with scribe_v2 and compares word overlap with the script
//   5. writes docs/december/own-voice-clone.json and the two mp3s to public/december/
// Re-running reuses an existing voice with the same name instead of creating a second one.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const live = process.argv.includes("--live");
const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!files.length)
  throw new Error("Pass one or more recordings of your own voice.");
const KEY = process.env.ELEVENLABS_API_KEY!;
const API = "https://api.elevenlabs.io";
const NAME = "Philippe Godfroy (own voice, IVC)";

const probe = files.map((f) => {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=codec_type",
    "-of",
    "json",
    f,
  ]).toString();
  const j = JSON.parse(out);
  const audio = (j.streams ?? []).some((s: any) => s.codec_type === "audio");
  return {
    file: basename(f),
    seconds: Math.round(Number(j.format?.duration ?? 0)),
    audio,
  };
});
console.table(probe);
const total = probe.reduce((s, p) => s + p.seconds, 0);
if (probe.some((p) => !p.audio)) throw new Error("A file has no audio stream.");
if (total < 60)
  throw new Error(
    `Only ${total} s of audio; record at least 60 s (90–180 s is best).`,
  );
if (!live) {
  console.log(
    `OK: ${total} s in ${files.length} file(s). Add --live to create the clone (uses credits).`,
  );
  process.exit(0);
}

const H = { "xi-api-key": KEY };
const existing = (
  await (
    await fetch(`${API}/v2/voices?search=${encodeURIComponent(NAME)}`, {
      headers: H,
    })
  ).json()
).voices?.find((v: any) => v.name === NAME);
let voiceId: string = existing?.voice_id;
if (!voiceId) {
  const form = new FormData();
  form.set("name", NAME);
  form.set(
    "description",
    "The owner's own voice, recorded by the owner for HarborVoice demos. Not for impersonating anyone else.",
  );
  form.set("remove_background_noise", "true");
  form.set(
    "labels",
    JSON.stringify({ language: "nl", accent: "flemish", use: "own voice" }),
  );
  for (const f of files)
    form.append("files", new Blob([readFileSync(f)]), basename(f));
  const r = await fetch(`${API}/v1/voices/add`, {
    method: "POST",
    headers: H,
    body: form,
  });
  const j = await r.json();
  if (!r.ok)
    throw new Error(
      `IVC create: ${r.status} ${JSON.stringify(j).slice(0, 400)}`,
    );
  voiceId = j.voice_id;
}

const checks = {
  nl: "Goeiedag, ik ben Philippe. Dit is mijn eigen stem, gekloond met ElevenLabs voor de HarborVoice-demo.",
  en: "Hello, I'm Philippe. This is my own voice, cloned with ElevenLabs for the HarborVoice demo.",
};
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
const results: any[] = [];
for (const [lang, text] of Object.entries(checks)) {
  const tts = await fetch(
    `${API}/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { ...H, "content-type": "application/json" },
      body: JSON.stringify({
        text,
        model_id: "eleven_v4_turbo",
        language_code: lang,
      }),
    },
  );
  if (!tts.ok)
    throw new Error(
      `TTS ${lang}: ${tts.status} ${(await tts.text()).slice(0, 300)}`,
    );
  const audio = Buffer.from(await tts.arrayBuffer());
  const out = `public/december/own-voice-${lang}.mp3`;
  writeFileSync(out, audio);
  const form = new FormData();
  form.set("model_id", "scribe_v2");
  form.set("language_code", lang);
  form.set("file", new Blob([audio]), `own-voice-${lang}.mp3`);
  const stt = await (
    await fetch(`${API}/v1/speech-to-text`, {
      method: "POST",
      headers: H,
      body: form,
    })
  ).json();
  const want = words(text),
    heard = new Set(words(stt.text ?? ""));
  const overlap = want.filter((w) => heard.has(w)).length / want.length;
  results.push({
    lang,
    file: out,
    heard: stt.text,
    wordOverlap: Math.round(overlap * 100) / 100,
  });
}
console.table(results.map(({ lang, wordOverlap }) => ({ lang, wordOverlap })));
writeFileSync(
  "docs/december/own-voice-clone.json",
  JSON.stringify(
    {
      createdAt: new Date().toISOString(),
      voiceId,
      name: NAME,
      recordings: probe,
      totalSeconds: total,
      checks: results,
    },
    null,
    1,
  ) + "\n",
);
if (results.some((r) => r.wordOverlap < 0.85)) process.exitCode = 1;
