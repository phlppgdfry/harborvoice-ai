// Alert delivery test on Nora's Main (22 Dec 2026, owner approved).
// The first test (14 Dec: 3 text calls, 6 of 9 tool results errors) fired no
// alert. This run makes the tool-failure monitor easier to trip and sends more
// traffic: N text-only conversations on Main in which every lookup_shipment
// client-tool call returns is_error. Nothing in production changes; the tools
// are client tools served by this script.
//   node --env-file=.env.local --import tsx scripts/december/alert-test.ts --live [N=10]
//   node --env-file=.env.local --import tsx scripts/december/alert-test.ts --tune   (monitor settings only)
import { writeFileSync } from "node:fs";

const KEY = process.env.ELEVENLABS_API_KEY!;
const AGENT =
  process.env.ELEVENLABS_AGENT_ID || "agent_6901m6t6k3tpfnk9n2z3q2h1et7a";
const API = "https://api.elevenlabs.io";
const H = { "xi-api-key": KEY, "content-type": "application/json" };
const live = process.argv.includes("--live");
const tune = process.argv.includes("--tune");
const N = Number(process.argv.find((a) => /^\d+$/.test(a)) || 10);

const getAgent = async () =>
  (
    await (
      await fetch(`${API}/v1/convai/agents/${AGENT}`, { headers: H })
    ).json()
  ).platform_settings.alerting;
const credits = async () => {
  const s = await (
    await fetch(`${API}/v1/user/subscription`, { headers: H })
  ).json();
  return s.character_count as number;
};

// Tool monitor: fire on 3 failures with as few as 3 samples, one suspect
// bucket and one bucket of history (defaults are unknown and may need more).
async function tuneMonitor() {
  const before = await getAgent();
  const alerting = structuredClone(before);
  alerting.monitor_configs.elevated_tool_failure_rate = {
    ...alerting.monitor_configs.elevated_tool_failure_rate,
    enabled: true,
    threshold: 0.1,
    min_failure_count: 3,
    min_sample_count: 3,
    min_history_bucket_count: 1,
    suspect_trigger_threshold: 1,
  };
  const r = await fetch(`${API}/v1/convai/agents/${AGENT}`, {
    method: "PATCH",
    headers: H,
    body: JSON.stringify({ platform_settings: { alerting } }),
  });
  if (!r.ok)
    throw new Error(`PATCH ${r.status} ${(await r.text()).slice(0, 300)}`);
  const after = await getAgent();
  return {
    before: before.monitor_configs.elevated_tool_failure_rate,
    after: after.monitor_configs.elevated_tool_failure_rate,
  };
}

async function call(i: number) {
  const { signed_url } = await (
    await fetch(
      `${API}/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(AGENT)}`,
      { headers: H },
    )
  ).json();
  let conversationId = "";
  let agentTurns = 0;
  let lastAgentAt = 0;
  const tools: { tool: string; isError: boolean }[] = [];
  const ws = new WebSocket(signed_url);
  const send = (m: unknown) => ws.send(JSON.stringify(m));
  ws.onmessage = (msg) => {
    const e = JSON.parse(String(msg.data));
    if (e.type === "conversation_initiation_metadata")
      conversationId = e.conversation_initiation_metadata_event.conversation_id;
    else if (e.type === "ping")
      send({ type: "pong", event_id: e.ping_event.event_id });
    else if (e.type === "agent_response") {
      agentTurns++;
      lastAgentAt = Date.now();
    } else if (e.type === "client_tool_call") {
      const { tool_name, tool_call_id } = e.client_tool_call;
      const isError = tool_name === "lookup_shipment";
      tools.push({ tool: tool_name, isError });
      send({
        type: "client_tool_result",
        tool_call_id,
        result: JSON.stringify(
          isError
            ? { error: "Lookup service unavailable (alert test)." }
            : { ok: false, message: "Not available in this test." },
        ),
        is_error: isError,
      });
    }
  };
  await new Promise<void>((res, rej) => {
    ws.onopen = () => res();
    ws.onerror = () => rej(new Error("WebSocket error"));
  });
  send({
    type: "conversation_initiation_client_data",
    conversation_config_override: { conversation: { text_only: true } },
  });
  const settle = async (n: number, maxMs = 30000) => {
    const until = Date.now() + maxMs;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 500));
      if (agentTurns >= n && Date.now() - lastAgentAt > 3000) return;
    }
  };
  await settle(1);
  const refs = ["HV-2048", "HV-2049", "HV-2050"];
  for (const ref of refs) {
    const before = agentTurns;
    send({
      type: "user_message",
      text: `Where is shipment ${ref}? Please look it up.`,
    });
    await settle(before + 1);
  }
  ws.close();
  return {
    i,
    conversationId,
    toolCalls: tools.length,
    toolErrors: tools.filter((t) => t.isError).length,
  };
}

if (!live && !tune) throw new Error("Pass --tune or --live.");
const report: any = { startedAt: new Date().toISOString(), agent: AGENT };
report.creditsUsedBefore = await credits();
report.monitor = await tuneMonitor();
console.log("tool monitor", JSON.stringify(report.monitor.after));
if (live) {
  report.calls = [];
  for (let i = 1; i <= N; i++) {
    const r = await call(i);
    report.calls.push(r);
    console.log(r);
  }
  report.totals = {
    conversations: report.calls.length,
    toolCalls: report.calls.reduce((s: number, c: any) => s + c.toolCalls, 0),
    toolErrors: report.calls.reduce((s: number, c: any) => s + c.toolErrors, 0),
  };
  report.finishedAt = new Date().toISOString();
  await new Promise((r) => setTimeout(r, 15000));
  report.creditsUsedAfter = await credits();
  report.creditsSpent = report.creditsUsedAfter - report.creditsUsedBefore;
}
writeFileSync(
  "docs/december/alert-test-2.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(report.totals, "credits", report.creditsSpent);
