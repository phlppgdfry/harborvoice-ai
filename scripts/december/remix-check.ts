// Objective check of the three Flemish remix previews (not a listening check):
// transcribe each with Scribe and compare with the script, word by word.
//   node --env-file=.env.local --import tsx scripts/december/remix-check.ts --live
import { readFileSync, writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this uses credits.");
const KEY = process.env.ELEVENLABS_API_KEY!;
const BASE = "https://api.elevenlabs.io";
const REPORT = "docs/december/creative.json";
const report = JSON.parse(readFileSync(REPORT, "utf8"));
const remix = report.voiceRemix as {
  text: string;
  previews: {
    file: string;
    transcript?: string;
    wordErrorRatePercent?: number;
  }[];
  transcriptCheck?: unknown;
};
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
function wer(ref: string, hyp: string) {
  const a = norm(ref),
    b = norm(hyp);
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) =>
      i === 0 ? j : j === 0 ? i : 0,
    ),
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return Math.round((d[a.length][b.length] / a.length) * 1000) / 10;
}
const credits = async () =>
  (
    await (
      await fetch(`${BASE}/v1/user/subscription`, {
        headers: { "xi-api-key": KEY },
      })
    ).json()
  ).character_count as number;

const c0 = await credits();
for (const p of remix.previews) {
  const form = new FormData();
  form.set("file", new Blob([readFileSync(p.file)]), p.file.split("/").pop()!);
  form.set("model_id", "scribe_v3");
  form.set("language_code", "nld");
  const r = await fetch(`${BASE}/v1/speech-to-text`, {
    method: "POST",
    headers: { "xi-api-key": KEY },
    body: form,
  });
  const j = await r.json();
  if (!r.ok)
    throw new Error(`STT ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
  p.transcript = j.text;
  p.wordErrorRatePercent = wer(remix.text, j.text);
  console.log(p.file, p.wordErrorRatePercent + "%", j.text);
}
remix.transcriptCheck = {
  checkedAt: new Date().toISOString(),
  model: "scribe_v3",
  credits: (await credits()) - c0,
  note: "Word error rate against the script. Numbers spoken as words (twintig achtenveertig) may be written as digits, which counts as an error here. Accent and naturalness still need a human listener.",
};
writeFileSync(REPORT, JSON.stringify(report, null, 2) + "\n");
