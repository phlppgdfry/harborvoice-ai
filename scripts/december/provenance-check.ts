// Content provenance: check ElevenLabs outputs (and one control tone) for the
// ElevenLabs watermark. Needs the `watermark` key permission (added 9 Dec 2026).
//   node --env-file=.env.local --import tsx scripts/december/provenance-check.ts --live
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this calls the API.");
const KEY = process.env.ELEVENLABS_API_KEY!;
const BASE = "https://api.elevenlabs.io";
const tone = join(mkdtempSync(join(tmpdir(), "hv-prov-")), "tone.mp3");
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

const files: [string, string, string][] = [
  [
    "public/december/demo-call-stereo.mp3",
    "TTS, then panned, concatenated and re-encoded with ffmpeg",
    "detected",
  ],
  [
    "public/december/northern-lights-repaired.mp3",
    "Music v2.5 composition plan",
    "detected",
  ],
  ["public/december/sfx-ship-horn.mp3", "Sound Effects v3", "detected"],
  [tone, "control: 440 Hz sine made with ffmpeg", "not detected"],
];
const credits = async () =>
  (
    await (
      await fetch(`${BASE}/v1/user/subscription`, {
        headers: { "xi-api-key": KEY },
      })
    ).json()
  ).character_count as number;
const c0 = await credits();
const results = [];
for (const [file, what, expected] of files) {
  const form = new FormData();
  form.set("file", new Blob([readFileSync(file)]), file.split("/").pop()!);
  const r = await fetch(`${BASE}/v1/content-provenance/watermark`, {
    method: "POST",
    headers: { "xi-api-key": KEY },
    body: form,
  });
  const body = await r.json();
  const detected = body.is_detected === true;
  results.push({
    file: file === tone ? "control-sine-tone.mp3 (generated locally)" : file,
    what,
    status: r.status,
    expected,
    detected,
    pass: (expected === "detected") === detected,
    details: body.details ?? null,
  });
  console.log(file, r.status, detected);
}
const report = {
  checkedAt: new Date().toISOString(),
  endpoint: "POST /v1/content-provenance/watermark (beta)",
  results,
  allPass: results.every((x) => x.pass),
  credits: (await credits()) - c0,
  note: "The stereo demo survived panning, concatenation and MP3 re-encoding. Not tested: heavy compression, speed changes, or audio played through a speaker and re-recorded.",
};
writeFileSync(
  "docs/december/provenance.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log("allPass", report.allPass, "credits", report.credits);
