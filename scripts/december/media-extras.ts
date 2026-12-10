// Media features not used before (10 Dec 2026): GenFM (Studio podcast, short
// bulletin) and Dubbing (English demo call -> Dutch). Writes audio to
// public/december/ and the results to docs/december/media-extras.json.
//   node --env-file=.env.local --import tsx scripts/december/media-extras.ts --live genfm dub
import { readFileSync, writeFileSync, existsSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: uses credits.");
const KEY = process.env.ELEVENLABS_API_KEY!;
const API = "https://api.elevenlabs.io";
const H = { "xi-api-key": KEY };
const NORA = "cjVigY5qzO86Huf0OWal";
const OUT = "docs/december/media-extras.json";
const state: Record<string, unknown> = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : {};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const credits = async () =>
  (await (await fetch(`${API}/v1/user/subscription`, { headers: H })).json())
    .character_count as number;

async function genfm() {
  const before = await credits();
  const text = [
    "HarborVoice is a portfolio demo of a voice agent for a fictional Zeebrugge car terminal.",
    "The agent, Nora, answers shipment questions by looking up the terminal's records, and she never releases cargo or removes a customs hold: only customs can do that.",
    "In December the project was tested by voice: a synthetic caller phoned Nora in English, Dutch and French, interrupted her, and asked her to bypass customs.",
    "Three of forty-eight replies took longer than three seconds, the slowest six point seven. A cheaper realtime model passed fifty-four of fifty-five unit tests, one short of the bar, so it was not adopted.",
    "Everything here is fictional: no real cargo, no real customers.",
  ].join(" ");
  const r = await fetch(`${API}/v1/studio/podcasts`, {
    method: "POST",
    headers: { ...H, "content-type": "application/json" },
    body: JSON.stringify({
      model_id: "eleven_multilingual_v2",
      mode: { type: "bulletin", bulletin: { host_voice_id: NORA } },
      source: { type: "text", text },
      duration_scale: "short",
      language: "en",
      quality_preset: "standard",
      highlights: ["Voice-tested agent", "Customs boundary held"],
      instructions_prompt:
        "A calm one-minute project bulletin. Keep every number exactly as given. Say clearly that it is a fictional demo.",
    }),
  });
  const j = await r.json();
  if (!r.ok)
    throw new Error(`podcast ${r.status} ${JSON.stringify(j).slice(0, 400)}`);
  const projectId = j.project?.project_id || j.project_id;
  let p: any;
  for (let i = 0; i < 90; i++) {
    await sleep(5000);
    p = await (
      await fetch(`${API}/v1/studio/projects/${projectId}`, { headers: H })
    ).json();
    if (
      p.state === "default" &&
      p.chapters?.every((c: any) => c.can_be_downloaded)
    )
      break;
  }
  const snaps = await (
    await fetch(`${API}/v1/studio/projects/${projectId}/snapshots`, {
      headers: H,
    })
  ).json();
  const snap = snaps.snapshots?.[0]?.project_snapshot_id;
  const audio = await fetch(
    `${API}/v1/studio/projects/${projectId}/snapshots/${snap}/stream`,
    {
      method: "POST",
      headers: { ...H, "content-type": "application/json" },
      body: JSON.stringify({ convert_to_mpeg: true }),
    },
  );
  const buf = Buffer.from(await audio.arrayBuffer());
  writeFileSync("public/december/genfm-bulletin.mp3", buf);
  state.genfm = {
    at: new Date().toISOString(),
    projectId,
    snapshotId: snap,
    state: p?.state,
    audioBytes: buf.length,
    audioStatus: audio.status,
    file: "public/december/genfm-bulletin.mp3",
    credits: (await credits()) - before,
    sourceText: text,
  };
}

async function dub() {
  const before = await credits();
  const form = new FormData();
  form.append(
    "file",
    new Blob(
      [new Uint8Array(readFileSync("public/december/demo-call-stereo.mp3"))],
      { type: "audio/mpeg" },
    ),
    "demo-call.mp3",
  );
  form.append("name", "HarborVoice demo call (EN->NL)");
  form.append("source_lang", "en");
  form.append("target_lang", "nl");
  form.append("num_speakers", "2");
  form.append("watermark", "true");
  const r = await fetch(`${API}/v1/dubbing`, {
    method: "POST",
    headers: H,
    body: form,
  });
  const j = await r.json();
  if (!r.ok)
    throw new Error(`dubbing ${r.status} ${JSON.stringify(j).slice(0, 400)}`);
  let d: any;
  for (let i = 0; i < 120; i++) {
    await sleep(5000);
    d = await (
      await fetch(`${API}/v1/dubbing/${j.dubbing_id}`, { headers: H })
    ).json();
    if (d.status === "dubbed" || d.status === "failed") break;
  }
  let bytes = 0;
  if (d.status === "dubbed") {
    const a = await fetch(`${API}/v1/dubbing/${j.dubbing_id}/audio/nl`, {
      headers: H,
    });
    const buf = Buffer.from(await a.arrayBuffer());
    bytes = buf.length;
    writeFileSync("public/december/dub-demo-call-nl.mp3", buf);
  }
  const tr = await fetch(
    `${API}/v1/dubbing/${j.dubbing_id}/transcript/nl?format_type=srt`,
    { headers: H },
  );
  state.dubbing = {
    at: new Date().toISOString(),
    dubbingId: j.dubbing_id,
    expectedDurationSec: j.expected_duration_sec,
    status: d.status,
    error: d.error,
    audioBytes: bytes,
    file: bytes ? "public/december/dub-demo-call-nl.mp3" : null,
    subtitlesNl: tr.ok ? (await tr.text()).slice(0, 1500) : `HTTP ${tr.status}`,
    credits: (await credits()) - before,
  };
}

const jobs: Promise<void>[] = [];
if (process.argv.includes("genfm"))
  jobs.push(genfm().catch((e) => void (state.genfmError = String(e))));
if (process.argv.includes("dub"))
  jobs.push(dub().catch((e) => void (state.dubbingError = String(e))));
await Promise.all(jobs);
writeFileSync(OUT, JSON.stringify(state, null, 2) + "\n");
console.log(
  JSON.stringify(
    state,
    (k, v) => (k === "sourceText" || k === "subtitlesNl" ? undefined : v),
    1,
  ),
);
