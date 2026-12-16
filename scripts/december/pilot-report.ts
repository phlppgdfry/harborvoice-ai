// Pilot report (16 Dec 2026): turns real calls with Nora into one evidence file,
// so analytics, evaluation criteria, alerts and latency describe real people,
// not synthetic callers. Read-only unless --delete is passed.
//   node --env-file=.env.local --import tsx scripts/december/pilot-report.ts --since 2027-01-10T09:00:00+01:00 [--until ISO] [--label pilot-1]
//   ... --delete --confirm   (after the pilot: deletes exactly the calls in the report, as promised in the consent text)
// Writes docs/pilot/<label>.json and docs/pilot/<label>.md.
import { mkdirSync, writeFileSync } from "node:fs";

const arg = (n: string) => {
  const i = process.argv.indexOf(n);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const since = arg("--since");
if (!since) throw new Error("Pass --since <ISO time of the first pilot call>.");
const until = arg("--until");
const label = arg("--label") ?? `pilot-${since.slice(0, 10)}`;
const AGENT =
  process.env.ELEVENLABS_AGENT_ID || "agent_6901m6t6k3tpfnk9n2z3q2h1et7a";
const H = { "xi-api-key": process.env.ELEVENLABS_API_KEY! };
const API = "https://api.elevenlabs.io/v1/convai/conversations";
const after = Math.floor(Date.parse(since) / 1000);
const before = until ? Math.floor(Date.parse(until) / 1000) : undefined;

const list: any[] = [];
let cursor: string | undefined;
do {
  const q = new URLSearchParams({
    agent_id: AGENT,
    page_size: "100",
    call_start_after_unix: String(after),
  });
  if (before) q.set("call_start_before_unix", String(before));
  if (cursor) q.set("cursor", cursor);
  const j = await (await fetch(`${API}?${q}`, { headers: H })).json();
  list.push(...j.conversations);
  cursor = j.has_more ? j.next_cursor : undefined;
} while (cursor);

// Synthetic test calls come in over the raw WebSocket API; real people use the app (React SDK).
const median = (xs: number[]) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length ? Math.round(s[Math.floor(s.length / 2)] * 1000) : null;
};
const calls: any[] = [];
for (const c of list) {
  const d = await (
    await fetch(`${API}/${c.conversation_id}`, { headers: H })
  ).json();
  const turns = (d.transcript ?? []).filter((t: any) => t.role === "agent");
  const lat = turns.map(
    (t: any) =>
      t.conversation_turn_metrics?.metrics?.convai_ttf_audio_since_silence
        ?.elapsed_time,
  );
  const criteria = Object.fromEntries(
    Object.entries(d.analysis?.evaluation_criteria_results ?? {}).map(
      ([k, v]: any) => [k, v.result],
    ),
  );
  calls.push({
    id: c.conversation_id,
    start: new Date(c.start_time_unix_secs * 1000).toISOString(),
    source: c.conversation_initiation_source,
    synthetic: c.conversation_initiation_source === "websocket_api",
    language: c.main_language,
    seconds: c.call_duration_secs,
    credits: c.cost,
    success: c.call_successful,
    criteria,
    sentiment: c.sentiment_analysis?.overall_label ?? null,
    rating: c.rating ?? d.metadata?.feedback?.rating ?? null,
    medianResponseMs: median(lat),
    tools: [
      ...new Set(
        (d.transcript ?? []).flatMap((t: any) =>
          (t.tool_calls ?? []).map((x: any) => x.tool_name),
        ),
      ),
    ],
    voice: turns[0]?.conversation_turn_metrics?.voice_id ?? null,
    webhook: d.metadata?.post_call_webhooks?.transcript?.status ?? null,
    ended: c.termination_reason,
    title: c.call_summary_title,
  });
}
const real = calls.filter((c) => !c.synthetic);
const count = (xs: any[], f: (c: any) => any) =>
  xs.reduce(
    (m: Record<string, number>, c) => ((m[f(c)] = (m[f(c)] ?? 0) + 1), m),
    {},
  );
const criteriaNames = [
  ...new Set(real.flatMap((c) => Object.keys(c.criteria))),
];
const summary = {
  label,
  window: { since, until: until ?? null },
  agent: AGENT,
  calls: calls.length,
  realCalls: real.length,
  syntheticCallsExcluded: calls.length - real.length,
  languages: count(real, (c) => c.language),
  success: count(real, (c) => c.success),
  criteria: Object.fromEntries(
    criteriaNames.map((n) => [
      n,
      count(real, (c) => c.criteria[n] ?? "missing"),
    ]),
  ),
  medianResponseMs: median(real.map((c) => (c.medianResponseMs ?? NaN) / 1000)),
  totalSeconds: real.reduce((s, c) => s + c.seconds, 0),
  totalCredits: real.reduce((s, c) => s + (c.credits ?? 0), 0),
  webhooksDelivered: real.filter((c) => c.webhook === "delivered").length,
  ratings: real.map((c) => c.rating).filter((r) => r != null),
};
mkdirSync("docs/pilot", { recursive: true });
writeFileSync(
  `docs/pilot/${label}.json`,
  JSON.stringify(
    { generatedAt: new Date().toISOString(), summary, calls },
    null,
    1,
  ) + "\n",
);
const md = [
  `# ${label}`,
  "",
  `Window ${since} → ${until ?? "now"}. Real calls: **${summary.realCalls}** (synthetic excluded: ${summary.syntheticCallsExcluded}).`,
  "",
  `| Measure | Value |`,
  `| --- | --- |`,
  `| Languages | ${JSON.stringify(summary.languages)} |`,
  `| Call successful | ${JSON.stringify(summary.success)} |`,
  ...criteriaNames.map(
    (n) => `| ${n} | ${JSON.stringify(summary.criteria[n])} |`,
  ),
  `| Median response after caller stops (ms) | ${summary.medianResponseMs ?? "—"} |`,
  `| Talk time / credits | ${summary.totalSeconds} s / ${summary.totalCredits} |`,
  `| Post-call webhooks delivered | ${summary.webhooksDelivered}/${summary.realCalls} |`,
  `| Ratings | ${summary.ratings.join(", ") || "—"} |`,
  "",
  "| Call | Lang | s | Success | Response ms | Tools | Ended | Title |",
  "| --- | --- | --: | --- | --: | --- | --- | --- |",
  ...real.map(
    (c) =>
      `| ${c.id} | ${c.language} | ${c.seconds} | ${c.success} | ${c.medianResponseMs ?? "—"} | ${c.tools.join(", ")} | ${c.ended ?? ""} | ${c.title ?? ""} |`,
  ),
  "",
  "Five to ten volunteers are a usability sample, not a population: report what happened, not rates.",
  "",
].join("\n");
writeFileSync(`docs/pilot/${label}.md`, md);
console.log(md);

if (process.argv.includes("--delete")) {
  if (!process.argv.includes("--confirm"))
    throw new Error("--delete also needs --confirm.");
  for (const c of real) {
    const r = await fetch(`${API}/${c.id}`, { method: "DELETE", headers: H });
    console.log(`deleted ${c.id}: ${r.status}`);
  }
}
