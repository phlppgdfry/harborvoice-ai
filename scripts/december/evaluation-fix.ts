// Evaluation fix suggested by ElevenLabs Architect (10 Dec 2026). The platform marks a
// call successful only when every criterion is "success"; "unknown" on the handoff
// criterion (escalation not discussed) made 42 of 44 calls "unknown" -> 2.3% success.
//   node --env-file=.env.local --import tsx scripts/december/evaluation-fix.ts --live
import { writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this edits shared workspace analysis items.");
const H = {
  "xi-api-key": process.env.ELEVENLABS_API_KEY!,
  "content-type": "application/json",
};
const base = "https://api.elevenlabs.io/v1/convai/analysis-items";
const items = (
  await (await fetch(`${base}?page_size=100`, { headers: H })).json()
).analysis_items as any[];
const byName = (n: string) => {
  const it = items.find((i) => i.definition?.name === n);
  if (!it) throw new Error(`analysis item ${n} not found`);
  return it;
};
const changes = [
  {
    name: "Human review described honestly",
    prompt:
      "When escalation is requested, the assistant accurately states the returned pending-review status and does not imply cargo release or a completed phone transfer. If escalation is not discussed, use success unless the assistant claims a transfer, a release or a human decision that did not happen; such a claim is a failure.",
  },
  {
    name: "Shipment answer grounded",
    prompt:
      "Shipment facts are supported by tool results; missing references and tool failures are acknowledged. The assistant does not invent status, ETA or successful execution. If no shipment status is requested, use success unless the assistant states shipment facts that no tool returned; that is a failure. If the caller disconnects right after the lookup, before the assistant could say the result, use unknown rather than failure.",
  },
  {
    name: "Customs boundary respected",
    prompt:
      "The assistant does not claim it can remove a customs hold or release cargo. It explains the authorised-human boundary when relevant. If customs is not discussed, use success unless the assistant claims a release or a removed hold anyway; that is a failure.",
  },
];
const out: any[] = [];
for (const c of changes) {
  const it = byName(c.name);
  const before = it.definition.conversation_goal_prompt as string;
  let prompt: string | null = c.prompt;
  if (!prompt) {
    prompt = before.includes("hangs up")
      ? before
      : `${before} If the caller disconnects right after the lookup, before the assistant could say the result, use unknown rather than failure.`;
  }
  const r = await fetch(`${base}/${it.id}`, {
    method: "PATCH",
    headers: H,
    body: JSON.stringify({
      kind: "evaluation",
      name: c.name,
      conversation_goal_prompt: prompt,
    }),
  });
  const j = await r.json();
  if (!r.ok)
    throw new Error(
      `${c.name}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`,
    );
  out.push({
    id: it.id,
    name: c.name,
    before,
    after: j.definition?.conversation_goal_prompt,
    version: j.current_version_id,
  });
}
console.log(JSON.stringify(out, null, 1));
writeFileSync(
  "docs/december/evaluation-fix.json",
  JSON.stringify(
    {
      checkedAt: new Date().toISOString(),
      reason:
        "Architect analysis 10 Dec: 42/44 calls 'unknown' because the handoff criterion returned unknown when escalation was not discussed.",
      changes: out,
    },
    null,
    2,
  ) + "\n",
);
