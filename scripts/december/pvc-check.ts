// Checks the owner's Professional Voice Clone (trained 21 Dec 2026 in the web app).
//   node --env-file=.env.local --import tsx scripts/december/pvc-check.ts <voice_id>
// Reads the training state (0 credits), then lets the voice say one Dutch and one
// English sentence with eleven_v4_turbo, transcribes both with scribe_v2 and
// compares word overlap. Writes public/december/own-voice-pvc-{nl,en}.mp3 and
// docs/december/own-voice-pvc.json. About 200 credits per run.
import { writeFileSync } from "node:fs";

const voiceId = process.argv[2];
if (!voiceId) throw new Error("Pass the PVC voice_id.");
const API = "https://api.elevenlabs.io";
const H = { "xi-api-key": process.env.ELEVENLABS_API_KEY! };

const v = await (
  await fetch(`${API}/v1/voices/${voiceId}`, { headers: H })
).json();
if (v.category !== "professional") throw new Error(`Not a PVC: ${v.category}`);
const states = Object.values(v.fine_tuning?.state ?? {});
const trained = states.length > 0 && states.every((s) => s === "fine_tuned");
const samples = (v.samples ?? []).map((s: any) => ({
  seconds: Math.round(s.duration_secs ?? 0),
}));
const trainingSeconds = samples.reduce((a: number, s: any) => a + s.seconds, 0);
console.log({ name: v.name, trained, models: states.length, trainingSeconds });
if (!trained) throw new Error("PVC not fully trained yet.");

const checks = {
  nl: "Goeiedag, ik ben Philippe. Referentie HV-2048 staat op kade vier, zone C. De douane houdt de container nog tegen.",
  en: "Hello, I'm Philippe. Reference HV-2048 is on quay four, zone C. Customs is still holding the container.",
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
  const out = `public/december/own-voice-pvc-${lang}.mp3`;
  writeFileSync(out, audio);
  const form = new FormData();
  form.set("model_id", "scribe_v2");
  form.set("language_code", lang);
  form.set("file", new Blob([audio]), `own-voice-pvc-${lang}.mp3`);
  const stt = await (
    await fetch(`${API}/v1/speech-to-text`, {
      method: "POST",
      headers: H,
      body: form,
    })
  ).json();
  const want = words(text);
  const heard = new Set(words(stt.text ?? ""));
  const overlap = want.filter((w) => heard.has(w)).length / want.length;
  results.push({
    lang,
    file: out,
    heard: stt.text,
    wordOverlap: Math.round(overlap * 100) / 100,
  });
}
console.table(
  results.map(({ lang, wordOverlap, heard }) => ({ lang, wordOverlap, heard })),
);
writeFileSync(
  "docs/december/own-voice-pvc.json",
  JSON.stringify(
    {
      checkedAt: new Date().toISOString(),
      voiceId,
      name: v.name,
      trainingLanguage: v.fine_tuning?.language,
      verifiedLanguages: [
        ...new Set(
          (v.verified_languages ?? []).map(
            (l: any) => `${l.language}/${l.accent}`,
          ),
        ),
      ],
      trainingSamples: samples,
      trainingSeconds,
      checks: results,
    },
    null,
    1,
  ) + "\n",
);
if (results.some((r) => r.wordOverlap < 0.85)) process.exitCode = 1;
