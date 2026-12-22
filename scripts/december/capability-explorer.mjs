// Capability Explorer (16 Dec 2026): one current status per ElevenLabs capability row.
// Source of truth = the 10 Nov matrix (docs/final-excellence/capability-matrix.json)
// plus the dated changes below, each with its evidence. Writes
//   docs/final-closeout/capability-status.json   (machine-readable current view)
//   public/learn/capabilities.html               (static, filterable page)
// and fails if the counts differ from the "Now" column in capability-status.md,
// so the page, the JSON and the prose cannot drift apart.
//   node scripts/december/capability-explorer.mjs          (write)
//   node scripts/december/capability-explorer.mjs --check  (CI: fail if files are stale)
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import { join, normalize } from "node:path";

const REPO = "https://github.com/phlppgdfry/harborvoice-ai/blob/main/";
const DEC = "docs/december/README.md";
const matrix = JSON.parse(
  readFileSync("docs/final-excellence/capability-matrix.json", "utf8"),
);

const BUCKETS = {
  verified: "Verified",
  configured: "Configured, delivery not yet proven",
  owner: "Waits for the owner",
  planned: "Planned",
  restricted: "Plan restricted or blocked",
  submitted: "Submitted for external review",
  na: "Not applicable or not supported",
};
const base = {
  "EXISTING AND VERIFIED": "verified",
  "VERIFIED LIVE": "verified",
  PLANNED: "planned",
  "PLAN RESTRICTED": "restricted",
  "PERMISSION BLOCKED": "restricted",
  BLOCKED: "restricted",
  "SUBMITTED FOR EXTERNAL REVIEW": "submitted",
  "IMPLEMENTED, NOT PROVIDER-VERIFIED": "configured",
  "NOT APPLICABLE": "na",
  "NOT SUPPORTED": "na",
  "NOT PROVIDER-VERIFIED": "na",
};

const change = (date, status, evidence, note) => ({
  date,
  status,
  evidence,
  note,
});
const changes = {
  "test-nextreply": change(
    "2026-11-24",
    "verified",
    "docs/final-closeout/agent-unit-tests.md",
    "3 Next Reply unit tests",
  ),
  "test-toolcall": change(
    "2026-11-24",
    "verified",
    "docs/final-closeout/agent-unit-tests.md",
    "5 Tool Call tests with exact parameter checks",
  ),
  "probabilistic-testing": change(
    "2026-11-24",
    "verified",
    "docs/final-closeout/agent-unit-tests.md",
    "5 repeats, 40/40",
  ),
  "python-sdk": change(
    "2026-11-24",
    "verified",
    "examples/python/agent_test_report.py",
    "Read-only Python SDK example",
  ),
  privacy: change(
    "2026-11-24",
    "owner",
    "docs/phase3/pilot-kit.md",
    "Recording on, unlimited retention kept by owner decision; pilot consent text matches",
  ),
  postcall: change(
    "2026-12-07",
    "verified",
    DEC,
    "Real calls delivered and accepted (200) by the production endpoint",
  ),
  "tts-ws": change(
    "2026-12-08",
    "verified",
    DEC,
    "TTS WebSocket latency; eleven_v4_turbo refused on stream-input",
  ),
  "dialogue-ws": change(
    "2026-12-09",
    "verified",
    DEC,
    "Dialogue over WebSocket",
  ),
  "multichannel-stt": change(
    "2026-12-08",
    "verified",
    DEC,
    'Two-speaker stereo demo call; "Quay" heard as "Key"',
  ),
  "audio-effects": change(
    "2026-12-09",
    "verified",
    DEC,
    "Audio effects example",
  ),
  "voice-remix": change(
    "2026-12-08",
    "verified",
    DEC,
    "3 Flemish previews; one saved as a voice on 10 Dec",
  ),
  "music-inpaint": change(
    "2026-12-08",
    "verified",
    DEC,
    "Repair passed on attempt 4",
  ),
  "music-extend": change(
    "2026-12-08",
    "verified",
    DEC,
    "Continuation of an existing track",
  ),
  "flows-agent": change(
    "2026-12-08",
    "verified",
    DEC,
    "Flow built by the Flows agent",
  ),
  "image-edit": change(
    "2026-12-08",
    "verified",
    DEC,
    "Edit of an existing still",
  ),
  "audio-native": change(
    "2026-12-08",
    "verified",
    DEC,
    "Narration player live on a Learn page; API project on 9 Dec",
  ),
  guardrails: change(
    "2026-12-08",
    "verified",
    DEC,
    "Measured on a branch, deliberately not merged",
  ),
  procedures: change(
    "2026-12-08",
    "verified",
    DEC,
    "Measured on a branch (8/10 vs 10/10), not merged",
  ),
  "realtime-models": change(
    "2026-12-09",
    "verified",
    DEC,
    "Measured on branches, not merged (54/55 unit tests)",
  ),
  spotlight: change("2026-12-10", "verified", DEC, "Synthetic traffic"),
  analytics: change("2026-12-10", "verified", DEC, "Synthetic traffic"),
  architect: change(
    "2026-12-10",
    "verified",
    "docs/december/evaluation-fix.json",
    "Explained the 2.3% success rate; evaluation fixed",
  ),
  otel: change(
    "2026-12-10",
    "verified",
    "docs/december/otel-collector-stored.json",
    "42 spans into a local Vector OTLP collector",
  ),
  "speech-engine": change(
    "2026-12-10",
    "verified",
    DEC,
    "Own rule-based server, 4/4 replies right",
  ),
  "agent-workflows": change(
    "2026-12-10",
    "verified",
    "docs/december/branch-features.json",
    "Shipment desk to customs desk, on branch final-features",
  ),
  "workflow-code": change(
    "2026-12-10",
    "verified",
    "scripts/december/branch-features.ts",
    "Workflow defined in versioned code",
  ),
  "handoff-agent": change(
    "2026-12-10",
    "verified",
    "docs/december/branch-features.json",
    "Insisting caller handed to the customs desk agent",
  ),
  "webhook-tools": change(
    "2026-12-10",
    "verified",
    "docs/december/branch-features.json",
    "Read-only tool on the public /api/status",
  ),
  multimodal: change(
    "2026-12-10",
    "verified",
    "docs/december/branch-features.json",
    "Image input with Gemini on the branch; off on Main",
  ),
  widget: change(
    "2026-12-10",
    "verified",
    "docs/december/widget-and-eval-after.json",
    "Dashboard preview, text chat with rating; not embedded publicly",
  ),
  genfm: change(
    "2026-12-10",
    "verified",
    "docs/december/genfm.json",
    '1:16 podcast; invented "live agent" fixed',
  ),
  lipsync: change(
    "2026-12-10",
    "verified",
    "docs/december/avatar-lipsync.json",
    "Redone with a matching female voice on 14 Dec",
  ),
  avatar: change(
    "2026-12-10",
    "verified",
    "docs/december/avatar-lipsync.json",
    "Stock avatar",
  ),
  monitoring: change(
    "2026-12-10",
    "restricted",
    DEC,
    "API answers monitoring_enterprise_only",
  ),
  "dubbing-studio": change(
    "2026-12-14",
    "verified",
    "docs/december/dubbing-studio.json",
    "Edited, regenerated and rendered in the web editor",
  ),
  "dubbing-key": change(
    "2026-12-14",
    "verified",
    "docs/december/dubbing-studio.json",
    "Key scoped with Dubbing write by the owner; API dub created (edits stay closed to the workspace)",
  ),
  "webhooks-general": change(
    "2026-12-16",
    "verified",
    "docs/december/nora-voice.json",
    "ElevenLabs reports the workspace webhook delivered (HTTP 200) for 3 of 3 calls",
  ),
  alerts: change(
    "2026-12-22",
    "verified",
    "docs/december/alert-test-2.json",
    "Tool-failure alerts (spike and sustained, lookup_shipment) fired after 12 test conversations with 34 tool errors; two convai_alerting_notification webhooks delivered with HTTP 200",
  ),
  ivc: change(
    "2026-12-22",
    "verified",
    "docs/december/own-voice-clone.json",
    "Owner's own 84 s recording cloned through the API (voices_write added with the owner's OK); Dutch and English check sentences transcribed back at 88% and 94% word overlap",
  ),
  pvc: change(
    "2026-12-21",
    "verified",
    "docs/december/own-voice-pvc.json",
    "Owner's own PVC trained on 18 min of English audio and live-verified in the app; a Dutch and an English check sentence transcribed back at 95% and 89% word overlap",
  ),
};

const rows = matrix.capabilities.map((c) => {
  const ch = changes[c.id];
  return {
    id: c.id,
    name: c.officialName,
    family: c.productFamily,
    status: ch?.status ?? base[c.finalVerificationStatus],
    since: ch?.date ?? "2026-11-10",
    ...(ch
      ? { note: ch.note, evidence: ch.evidence }
      : /^[\w./-]+\.\w+$/.test(c.existingImplementation)
        ? {
            note: "Existing implementation (10 Nov matrix)",
            evidence: normalize(
              join("docs/final-excellence", c.existingImplementation),
            ),
          }
        : { note: c.existingImplementation, evidence: null }),
    docs: c.officialDocumentation ?? null,
  };
});
for (const id of Object.keys(changes))
  if (!rows.some((r) => r.id === id))
    throw Error(`change for unknown row ${id}`);
for (const r of rows) if (!r.status) throw Error(`no status for ${r.id}`);

const counts = Object.fromEntries(
  Object.keys(BUCKETS).map((b) => [
    b,
    rows.filter((r) => r.status === b).length,
  ]),
);
const allowed = rows.length - counts.restricted - counts.na;

// Compare with the "Now" column of capability-status.md.
const md = readFileSync("docs/final-closeout/capability-status.md", "utf8");
const mdRow = (label) => {
  const line = md.split("\n").find((l) => l.startsWith(`| ${label}`));
  if (!line) throw Error(`capability-status.md has no row "${label}"`);
  return Number(
    line
      .split("|")
      .filter((s) => s.trim())
      .at(-1)
      .replace(/\D/g, ""),
  );
};
const expect = {
  verified: mdRow("Verified"),
  configured: mdRow("Configured"),
  owner: mdRow("Waits for the owner"),
  planned: mdRow("Planned"),
  restricted: mdRow("Plan restricted"),
  submitted: mdRow("Submitted"),
  na: mdRow("Not applicable"),
};
const diff = Object.keys(expect).filter((k) => expect[k] !== counts[k]);
if (diff.length)
  throw Error(
    `counts differ from capability-status.md: ${diff.map((k) => `${k} md=${expect[k]} rows=${counts[k]}`).join(", ")}`,
  );

const json = await format(
  JSON.stringify(
    {
      source:
        "docs/final-excellence/capability-matrix.json + dated changes in scripts/december/capability-explorer.mjs",
      rows: rows.length,
      allowedOnThisPlan: allowed,
      counts,
      capabilities: rows,
    },
    null,
    1,
  ) + "\n",
  { parser: "json" },
);

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const families = [...new Set(rows.map((r) => r.family))].sort();
const lastChange = Object.values(changes)
  .map((c) => c.date)
  .sort()
  .at(-1);
const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>ElevenLabs Capability Explorer · HarborVoice Learn</title>
    <meta name="description" content="Every ElevenLabs capability HarborVoice tried, with its current status and the evidence behind it: ${counts.verified} of ${rows.length} rows verified." />
    <link rel="stylesheet" href="learn.css" />
    <style>
      .cx-filters { display: flex; flex-wrap: wrap; gap: 8px 16px; margin: 16px 0; align-items: end; }
      .cx-filters label { display: flex; flex-direction: column; font-size: 14px; color: var(--muted); }
      .cx-filters select, .cx-filters input { font: inherit; padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); color: var(--ink); }
      .cx-counts { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; list-style: none; }
      .cx-counts li { border: 1px solid var(--line); border-radius: 8px; padding: 6px 12px; background: var(--surface); font-size: 15px; }
      .cx-counts strong { font-size: 20px; margin-right: 6px; }
      table.cx { width: 100%; border-collapse: collapse; font-size: 15px; }
      table.cx th, table.cx td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--line); }
      table.cx td.st { white-space: nowrap; }
      .badge { display: inline-block; border-radius: 999px; padding: 1px 10px; font-size: 13px; border: 1px solid var(--line); }
      .b-verified { background: var(--note-bg); border-color: var(--accent); }
      .b-configured, .b-owner, .b-planned { background: var(--warn-bg); border-color: var(--warn-line); }
      .cx-wrap { overflow-x: auto; }
    </style>
  </head>
  <body>
    <a class="skip" href="#content">Skip to content</a>
    <header class="top">
      <nav aria-label="Learn">
        <a class="brand" href="./">HarborVoice Learn</a>
        <a href="reliable-voice-agents.html">Reliable agents</a>
        <a href="testing-voice-agents.html">Testing</a>
        <a href="narrated-product-film-flow.html">Creative Flow</a>
        <a href="workshop.html">Workshop</a>
        <a href="capabilities.html" aria-current="page">Capabilities</a>
        <a href="../">Home</a>
        <a href="../app.html">Demo</a>
      </nav>
    </header>
    <main id="content">
      <h1>ElevenLabs Capability Explorer</h1>
      <p>Every ElevenLabs capability this project set out to try, with its status today and a link to the evidence. Generated from the <a href="${REPO}docs/final-excellence/capability-matrix.json">10 November matrix</a> plus dated changes; last change ${lastChange}. <strong>${counts.verified} of ${rows.length}</strong> rows are verified, ${counts.verified} of the ${allowed} this Creator plan allows (${Math.round((counts.verified / allowed) * 100)}%).</p>
      <p class="note">"Verified" means used for real at least once, often on synthetic traffic or on an experiment branch; the note says which. It is not a claim of production scale. HarborVoice is an independent project and is not affiliated with or endorsed by ElevenLabs. AI assistance: this page is generated by a script written with an AI coding assistant; every status links to the evidence it was taken from.</p>
      <ul class="cx-counts">
${Object.entries(BUCKETS)
  .map(([k, v]) => `        <li><strong>${counts[k]}</strong>${esc(v)}</li>`)
  .join("\n")}
      </ul>
      <form class="cx-filters" aria-label="Filter capabilities" onsubmit="return false">
        <label>Status
          <select id="f-status"><option value="">All</option>${Object.entries(
            BUCKETS,
          )
            .map(([k, v]) => `<option value="${k}">${esc(v)}</option>`)
            .join("")}</select>
        </label>
        <label>Product family
          <select id="f-family"><option value="">All</option>${families.map((f) => `<option>${esc(f)}</option>`).join("")}</select>
        </label>
        <label>Search
          <input id="f-q" type="search" placeholder="e.g. dubbing" />
        </label>
        <p id="f-shown" aria-live="polite">${rows.length} shown</p>
      </form>
      <div class="cx-wrap">
        <table class="cx">
          <thead><tr><th scope="col">Capability</th><th scope="col">Family</th><th scope="col">Status</th><th scope="col">Since</th><th scope="col">What happened</th></tr></thead>
          <tbody>
${rows
  .map(
    (
      r,
    ) => `            <tr data-status="${r.status}" data-family="${esc(r.family)}">
              <td><strong>${esc(r.name)}</strong><br /><code>${esc(r.id)}</code>${r.docs ? ` · <a href="${esc(r.docs)}">docs</a>` : ""}</td>
              <td>${esc(r.family)}</td>
              <td class="st"><span class="badge b-${r.status}">${esc(BUCKETS[r.status])}</span></td>
              <td>${r.since}</td>
              <td>${esc(r.note)}${r.evidence ? ` <a href="${REPO}${r.evidence}">Evidence</a>` : ""}</td>
            </tr>`,
  )
  .join("\n")}
          </tbody>
        </table>
      </div>
      <p>Machine-readable: <a href="${REPO}docs/final-closeout/capability-status.json">capability-status.json</a>. Prose and counts over time: <a href="${REPO}docs/final-closeout/capability-status.md">capability-status.md</a>.</p>
    </main>
    <script>
      (() => {
        const s = document.getElementById("f-status"), f = document.getElementById("f-family"), q = document.getElementById("f-q"), out = document.getElementById("f-shown");
        const rows = [...document.querySelectorAll("table.cx tbody tr")];
        const apply = () => {
          const term = q.value.trim().toLowerCase();
          let n = 0;
          for (const r of rows) {
            const show = (!s.value || r.dataset.status === s.value) && (!f.value || r.dataset.family === f.value) && (!term || r.textContent.toLowerCase().includes(term));
            r.hidden = !show;
            if (show) n++;
          }
          out.textContent = n + " shown";
        };
        for (const el of [s, f, q]) el.addEventListener("input", apply);
      })();
    </script>
    <script src="learn.js" defer></script>
  </body>
</html>
`;

const targets = [
  ["docs/final-closeout/capability-status.json", json],
  ["public/learn/capabilities.html", html],
];
if (process.argv.includes("--check")) {
  const stale = targets.filter(([p, c]) => {
    try {
      return readFileSync(p, "utf8") !== c;
    } catch {
      return true;
    }
  });
  if (stale.length)
    throw Error(
      `stale: ${stale.map(([p]) => p).join(", ")}; run node scripts/december/capability-explorer.mjs`,
    );
  console.log("capability explorer up to date", counts);
} else {
  for (const [p, c] of targets) writeFileSync(p, c);
  console.log(counts, `allowed ${allowed}`);
}
