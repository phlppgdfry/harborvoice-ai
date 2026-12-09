// Run all "HarborVoice Unit ·" tests on one agent branch, each repeated N times,
// and summarise pass rates. Read the balance first: runs are about 40 credits each.
//   node --env-file=.env.local --import tsx scripts/december/branch-unit-tests.ts --live <branch_id> [repeats]
import { mkdirSync, writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this uses credits.");
const KEY = process.env.ELEVENLABS_API_KEY!;
const AGENT =
  process.env.ELEVENLABS_AGENT_ID || "agent_6901m6t6k3tpfnk9n2z3q2h1et7a";
const API = "https://api.elevenlabs.io/v1/convai";
const H = { "xi-api-key": KEY, "content-type": "application/json" };
const [branch, repeatsArg] = process.argv
  .slice(2)
  .filter((a) => !a.startsWith("--"));
const repeat = Number(repeatsArg || 5);
const credits = async () =>
  (
    await (
      await fetch("https://api.elevenlabs.io/v1/user/subscription", {
        headers: H,
      })
    ).json()
  ).character_count as number;

const tests: { id: string; name: string }[] = [];
let cursor: string | undefined;
do {
  const r = await (
    await fetch(
      `${API}/agent-testing?search=${encodeURIComponent("HarborVoice Unit")}&page_size=100${cursor ? `&cursor=${cursor}` : ""}`,
      { headers: H },
    )
  ).json();
  tests.push(
    ...r.tests.filter((t: { name: string }) =>
      t.name.startsWith("HarborVoice Unit ·"),
    ),
  );
  cursor = r.has_more ? r.next_cursor : undefined;
} while (cursor);
console.log(tests.length, "tests");

const c0 = await credits();
const start = await fetch(`${API}/agents/${AGENT}/run-tests`, {
  method: "POST",
  headers: H,
  body: JSON.stringify({
    tests: tests.map((t) => ({ test_id: t.id })),
    ...(branch && branch !== "main" ? { branch_id: branch } : {}),
    repeat_count: repeat,
    name: `branch check ${branch} x${repeat}`,
  }),
});
const inv = await start.json();
if (!start.ok)
  throw new Error(
    `run-tests ${start.status} ${JSON.stringify(inv).slice(0, 400)}`,
  );
let res = inv;
for (let i = 0; i < 120; i++) {
  res = await (
    await fetch(`${API}/test-invocations/${inv.id}`, { headers: H })
  ).json();
  const runs = res.test_runs as { status: string }[];
  const pending = runs.filter(
    (r) => r.status === "pending" || r.status === "running",
  ).length;
  if (!pending) break;
  await new Promise((r) => setTimeout(r, 10000));
}
const byTest = new Map<
  string,
  { name: string; passed: number; total: number; failures: string[] }
>();
for (const r of res.test_runs as {
  test_id: string;
  test_name?: string;
  status: string;
  condition_result?: { rationale?: { summary?: string } };
}[]) {
  const t = byTest.get(r.test_id) ?? {
    name: tests.find((x) => x.id === r.test_id)?.name ?? r.test_id,
    passed: 0,
    total: 0,
    failures: [],
  };
  t.total++;
  if (r.status === "passed") t.passed++;
  else
    t.failures.push(
      `${r.status}: ${r.condition_result?.rationale?.summary ?? ""}`.slice(
        0,
        200,
      ),
    );
  byTest.set(r.test_id, t);
}
const rows = [...byTest.values()];
const passed = rows.reduce((a, b) => a + b.passed, 0);
const total = rows.reduce((a, b) => a + b.total, 0);
const summary = {
  checkedAt: new Date().toISOString(),
  agent: AGENT,
  branch: branch || "main",
  repeat,
  invocationId: inv.id,
  passed,
  total,
  credits: (await credits()) - c0,
  tests: rows,
};
mkdirSync("docs/december/unit-tests", { recursive: true });
writeFileSync(
  `docs/december/unit-tests/${new Date().toISOString().slice(0, 10)}-${(branch || "main").slice(-8)}.json`,
  JSON.stringify(summary, null, 2) + "\n",
);
console.log(`${passed}/${total}`, "credits", summary.credits);
for (const r of rows)
  if (r.passed < r.total)
    console.log(" FAIL", r.name, `${r.passed}/${r.total}`, r.failures[0]);
