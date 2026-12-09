// Create (or reuse) agent branches for the turn-taking comparison of 9 Dec 2026.
// Each branch starts from Nora's live Main version and changes one setting.
//   node --env-file=.env.local --import tsx scripts/december/turn-branches.ts --live
import { writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this changes agent branches (not Main).");
const KEY = process.env.ELEVENLABS_API_KEY!;
const AGENT =
  process.env.ELEVENLABS_AGENT_ID || "agent_6901m6t6k3tpfnk9n2z3q2h1et7a";
const BASE = `https://api.elevenlabs.io/v1/convai/agents/${AGENT}`;
const H = { "xi-api-key": KEY, "content-type": "application/json" };

const variants: {
  name: string;
  description: string;
  conversation_config: Record<string, unknown>;
}[] = [
  {
    name: "exp-realtime-mini",
    description:
      "9 Dec: conversation_config.realtime_model = eleven_realtime_v1_mini",
    conversation_config: { realtime_model: "eleven_realtime_v1_mini" },
  },
  {
    name: "exp-realtime-max",
    description:
      "9 Dec: conversation_config.realtime_model = eleven_realtime_v1_max",
    conversation_config: {
      realtime_model: "eleven_realtime_v1_max",
      // Max reasons before it answers and needs at least 1,024 tokens (Main: 450).
      agent: { prompt: { max_tokens: 1024 } },
    },
  },
  {
    name: "exp-turn-eager",
    description: "9 Dec: turn.turn_eagerness = eager (Main: normal)",
    conversation_config: { turn: { turn_eagerness: "eager" } },
  },
];

const main = await (await fetch(BASE, { headers: H })).json();
const list = await (await fetch(`${BASE}/branches`, { headers: H })).json();
const out: Record<string, unknown>[] = [];
for (const v of variants) {
  let id = (list.results as { id: string; name: string }[]).find(
    (b) => b.name === v.name,
  )?.id;
  if (!id) {
    const r = await fetch(`${BASE}/branches`, {
      method: "POST",
      headers: H,
      body: JSON.stringify({
        parent_version_id: main.version_id,
        name: v.name,
        description: v.description,
      }),
    });
    const j = await r.json();
    if (!r.ok)
      throw new Error(
        `create ${v.name}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`,
      );
    id = j.created_branch_id;
  }
  const p = await fetch(`${BASE}?branch_id=${id}`, {
    method: "PATCH",
    headers: H,
    body: JSON.stringify({ conversation_config: v.conversation_config }),
  });
  const pj = await p.json();
  const got = await (
    await fetch(`${BASE}?branch_id=${id}`, { headers: H })
  ).json();
  const applied = {
    realtime_model: got.conversation_config?.realtime_model ?? null,
    turn_eagerness: got.conversation_config?.turn?.turn_eagerness,
  };
  console.log(
    v.name,
    id,
    p.status,
    JSON.stringify(applied),
    p.ok ? "" : JSON.stringify(pj).slice(0, 300),
  );
  out.push({
    ...v,
    branchId: id,
    patchStatus: p.status,
    applied,
    versionId: got.version_id,
    mainVersionId: main.version_id,
  });
}
writeFileSync(
  "docs/december/turn-branches.json",
  JSON.stringify(out, null, 2) + "\n",
);
