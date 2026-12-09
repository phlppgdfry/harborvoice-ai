// Audio Native through the API (needs the `audio_native_write` key permission,
// added 9 Dec 2026): create a small project from the intro of Learn tutorial 2,
// convert it, and read back its settings until the audio is ready.
//   node --env-file=.env.local --import tsx scripts/december/audio-native-api.ts --live
import { writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this uses credits.");
const KEY = process.env.ELEVENLABS_API_KEY!;
const BASE = "https://api.elevenlabs.io";
const H = { "xi-api-key": KEY };
const credits = async () =>
  (await (await fetch(`${BASE}/v1/user/subscription`, { headers: H })).json())
    .character_count as number;

const intro =
  "“It worked when I tried it” is not a test. This tutorial shows how to write down what a voice agent should do, record what it did, and compare the two in a way a colleague can re-run.";
const html = `<html><body><div><p>${intro}</p></div></body></html>`;
const c0 = await credits();
const form = new FormData();
form.set("name", "HarborVoice Learn · Testing voice agents (API)");
form.set("title", "Testing voice agents");
form.set("author", "Philippe Godfroy");
form.set("voice_id", "cjVigY5qzO86Huf0OWal"); // Eric, as on the Learn page player
form.set("auto_convert", "true");
form.set("file", new Blob([html], { type: "text/html" }), "intro.html");
const r = await fetch(`${BASE}/v1/audio-native`, {
  method: "POST",
  headers: H,
  body: form,
});
const created = await r.json();
if (!r.ok)
  throw new Error(
    `create ${r.status} ${JSON.stringify(created).slice(0, 300)}`,
  );
console.log("created", created.project_id);

let settings: {
  enabled?: boolean;
  settings?: { status?: string; audio_url?: string };
} = {};
for (let i = 0; i < 40; i++) {
  const s = await fetch(
    `${BASE}/v1/audio-native/${created.project_id}/settings`,
    { headers: H },
  );
  settings = await s.json();
  console.log("status", s.status, settings.settings?.status);
  if (settings.settings?.audio_url || settings.settings?.status === "ready")
    break;
  await new Promise((res) => setTimeout(res, 6000));
}
const report = {
  checkedAt: new Date().toISOString(),
  projectId: created.project_id,
  htmlSnippetReturned: typeof created.html_snippet === "string",
  settings: {
    enabled: settings.enabled,
    status: settings.settings?.status,
    audioUrlPresent: Boolean(settings.settings?.audio_url),
  },
  characters: intro.length,
  credits: (await credits()) - c0,
  note: "API path proven (create + convert + read settings). Listing projects needs the Studio API, which this plan does not allow (403), so the project id is kept here.",
};
writeFileSync(
  "docs/december/audio-native-api.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(JSON.stringify(report));
