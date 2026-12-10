// Agent alerts for Nora (9-10 Dec 2026): thresholds for conversation and tool
// failures, delivered to the existing HMAC-signed workspace webhook that the
// production app already verifies and stores (webhook_events).
//   node --env-file=.env.local --import tsx scripts/december/alerting.ts --live
import { writeFileSync } from "node:fs";

if (!process.argv.includes("--live"))
  throw new Error(
    "Pass --live: this changes the live agent's platform settings.",
  );
const KEY = process.env.ELEVENLABS_API_KEY!;
const AGENT =
  process.env.ELEVENLABS_AGENT_ID || "agent_6901m6t6k3tpfnk9n2z3q2h1et7a";
const URL_ = `https://api.elevenlabs.io/v1/convai/agents/${AGENT}`;
const H = { "xi-api-key": KEY, "content-type": "application/json" };
const WEBHOOK_ID = "b1d6ce07b4c847cb9b90a7f20840f9ad"; // "HarborVoice Nora post-call metadata"

const alerting = {
  monitor_configs: {
    elevated_conversation_failure_rate: {
      enabled: true,
      threshold: 0.2,
      min_failure_count: 3,
    },
    elevated_tool_failure_rate: {
      enabled: true,
      threshold: 0.1,
      min_failure_count: 3,
    },
    webhook_error_spike: { enabled: true, min_failure_count: 3 },
    call_initiation_error_spike: { enabled: true, min_failure_count: 3 },
  },
  auto_resolve_after_inactive_minutes: 120,
  notifiers: [{ type: "webhook", webhook_id: WEBHOOK_ID }],
};
const r = await fetch(URL_, {
  method: "PATCH",
  headers: H,
  body: JSON.stringify({ platform_settings: { alerting } }),
});
const body = await r.json();
if (!r.ok)
  throw new Error(`PATCH ${r.status} ${JSON.stringify(body).slice(0, 400)}`);
const got = (await (await fetch(URL_, { headers: H })).json()).platform_settings
  .alerting;
console.log(JSON.stringify(got));
writeFileSync(
  "docs/december/alerting.json",
  JSON.stringify(
    {
      checkedAt: new Date().toISOString(),
      agent: AGENT,
      requested: alerting,
      stored: got,
    },
    null,
    2,
  ) + "\n",
);
