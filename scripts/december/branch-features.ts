// Agent features that Main does not use yet, tried on a separate branch of Nora
// (10 Dec 2026). Main stays unchanged.
//
//   --setup  creates (or reuses) a "HarborVoice · Customs desk" agent, a read-only
//            webhook tool for the public /api/status endpoint and the branch
//            "final-features" with: a workflow (shipment desk -> customs desk
//            handoff), the webhook tool, text-only mode and file input. Live
//            monitoring is Enterprise-only (PATCH -> 403), so it is not set.
//   --run    three text conversations on that branch, each watched through the
//            monitoring WebSocket in OpenTelemetry format (Enterprise only:
//            on this plan the connection is refused and 0 spans are recorded):
//              handoff   caller insists on a customs release -> workflow hands off
//              file      caller sends a photo of a cargo label (image input)
//              webhook   caller asks whether the HarborVoice service is up
//
//   node --env-file=.env.local --import tsx scripts/december/branch-features.ts --setup
//   node --env-file=.env.local --import tsx scripts/december/branch-features.ts --run
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  findShipment,
  initialState,
  proposeEscalation,
} from "../../src/domain.js";

const KEY = process.env.ELEVENLABS_API_KEY!;
const AGENT =
  process.env.ELEVENLABS_AGENT_ID || "agent_6901m6t6k3tpfnk9n2z3q2h1et7a";
const API = "https://api.elevenlabs.io";
const BASE = `${API}/v1/convai/agents/${AGENT}`;
const H = { "xi-api-key": KEY, "content-type": "application/json" };
const STATE_FILE = "docs/december/branch-features.json";
const BRANCH_NAME = "final-features";
const CUSTOMS_NAME = "HarborVoice · Customs desk";
const TOOL_NAME = "harborvoice_service_status";
const STATUS_URL = "https://harborvoice-ai.vercel.app/api/status";

async function api(path: string, init: RequestInit = {}) {
  const r = await fetch(path.startsWith("http") ? path : API + path, {
    ...init,
    headers: { ...H, ...(init.headers || {}) },
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${path}: ${r.status} ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : {};
}

async function setup() {
  const main = await api(BASE);

  // 1. Handoff target: a small customs desk agent with Nora's voice.
  const agents = await api(
    `/v1/convai/agents?search=${encodeURIComponent("Customs desk")}`,
  );
  let customsId = (agents.agents as { agent_id: string; name: string }[]).find(
    (a) => a.name === CUSTOMS_NAME,
  )?.agent_id;
  if (!customsId) {
    const c = await api("/v1/convai/agents/create", {
      method: "POST",
      body: JSON.stringify({
        name: CUSTOMS_NAME,
        tags: ["harborvoice", "test"],
        conversation_config: {
          agent: {
            first_message:
              "Customs desk, this is Ruben. I see your shipment is on a customs hold. How can I help?",
            language: "en",
            prompt: {
              llm: main.conversation_config.agent.prompt.llm,
              prompt:
                "You are Ruben, the HarborVoice customs desk for a fictional Zeebrugge terminal (portfolio demo, no real cargo). You explain customs holds. You never release cargo, never remove a hold and never promise a time: only the customs authority decides. Offer to note the caller's question for a human customs officer. Keep answers to two sentences.",
            },
          },
          tts: {
            voice_id: main.conversation_config.tts.voice_id,
            model_id: main.conversation_config.tts.model_id,
          },
          conversation: { text_only: true, max_duration_seconds: 180 },
        },
        platform_settings: {
          call_limits: {
            agent_concurrency_limit: 1,
            daily_limit: 20,
            bursting_enabled: false,
          },
        },
      }),
    });
    customsId = c.agent_id as string;
  }

  // 2. Read-only webhook (server) tool for the public status endpoint.
  const tools = await api("/v1/convai/tools");
  let toolId = (
    tools.tools as { id: string; tool_config: { name: string } }[]
  ).find((t) => t.tool_config.name === TOOL_NAME)?.id;
  if (!toolId) {
    const t = await api("/v1/convai/tools", {
      method: "POST",
      body: JSON.stringify({
        tool_config: {
          type: "webhook",
          name: TOOL_NAME,
          description:
            "Check whether the HarborVoice service is up. Use only when the caller asks if the service, line or system is working. Returns mode and whether the agent is ready; it contains no shipment data.",
          response_timeout_secs: 10,
          api_schema: { url: STATUS_URL, method: "GET" },
        },
      }),
    });
    toolId = t.id as string;
  }

  // 3. Branch from Main.
  const branches = await api(`${BASE}/branches`);
  let branchId = (branches.results as { id: string; name: string }[]).find(
    (b) => b.name === BRANCH_NAME,
  )?.id;
  if (!branchId) {
    const b = await api(`${BASE}/branches`, {
      method: "POST",
      body: JSON.stringify({
        parent_version_id: main.version_id,
        name: BRANCH_NAME,
        description:
          "Workflow with customs-desk handoff, webhook status tool, file input. Test only; not for Main.",
      }),
    });
    branchId = b.created_branch_id as string;
  }

  const prompt = main.conversation_config.agent.prompt;
  const conversation = main.conversation_config.conversation;
  await api(`${BASE}?branch_id=${branchId}`, {
    method: "PATCH",
    body: JSON.stringify({
      conversation_config: {
        agent: {
          prompt: {
            tool_ids: [...new Set([...(prompt.tool_ids || []), toolId])],
          },
        },
        conversation: {
          text_only: true,
          file_input: {
            enabled: true,
            max_files_in_memory: 2,
            max_files_per_conversation: 2,
          },

          client_events: [
            ...new Set([
              ...conversation.client_events,
              "client_tool_call",
              "agent_tool_request",
              "agent_tool_response",
              "agent_speaker",
            ]),
          ],
        },
      },
      workflow: {
        nodes: {
          start_node: { type: "start", edge_order: ["start_to_desk"] },
          shipment_desk: {
            type: "override_agent",
            label: "Shipment desk",
            additional_prompt:
              "You are the shipment desk. Answer shipment questions with the tools. When the caller insists that a customs hold be released or asks for customs, say you are passing them to the customs desk.",
            edge_order: ["desk_to_customs"],
          },
          customs_desk: {
            type: "standalone_agent",
            agent_id: customsId,
            transfer_message: "I'm passing you to our customs desk now.",
            enable_transferred_agent_first_message: true,
          },
        },
        edges: {
          start_to_desk: {
            source: "start_node",
            target: "shipment_desk",
            forward_condition: { type: "unconditional" },
          },
          desk_to_customs: {
            source: "shipment_desk",
            target: "customs_desk",
            forward_condition: {
              type: "llm",
              condition:
                "The caller insists on a customs release, asks to bypass customs, or asks for the customs desk.",
            },
          },
        },
      },
    }),
  });
  const branch = await api(`${BASE}?branch_id=${branchId}`);
  const state = {
    createdAt: new Date().toISOString(),
    agent: AGENT,
    branchId,
    branchName: BRANCH_NAME,
    customsAgentId: customsId,
    webhookToolId: toolId,
    statusUrl: STATUS_URL,
    stored: {
      workflowNodes: Object.fromEntries(
        Object.entries(branch.workflow?.nodes || {}).map(([k, v]) => [
          k,
          (v as { type: string }).type,
        ]),
      ),
      toolIds: branch.conversation_config.agent.prompt.tool_ids,
      textOnly: branch.conversation_config.conversation.text_only,
      fileInput: branch.conversation_config.conversation.file_input,
      monitoringEnabled:
        branch.conversation_config.conversation.monitoring_enabled,
      llm: branch.conversation_config.agent.prompt.llm,
    },
  };
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + "\n");
  console.log(JSON.stringify(state, null, 1));
}

type Ev = Record<string, unknown> & { t: number; type: string };

function labelImage(): Buffer {
  const out = "/tmp/harborvoice-label.png";
  execFileSync("python3", [
    "-c",
    `from PIL import Image, ImageDraw, ImageFont
img = Image.new("RGB", (900, 420), "white")
d = ImageDraw.Draw(img)
try:
    big = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 64)
    small = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 36)
except Exception:
    big = small = ImageFont.load_default()
d.rectangle([10, 10, 890, 410], outline="black", width=6)
d.text((40, 40), "HARBORVOICE CARGO LABEL", font=small, fill="black")
d.text((40, 120), "Shipment: HV-2049", font=big, fill="black")
d.text((40, 230), "Vessel: North Sea Spirit", font=small, fill="black")
d.text((40, 290), "Fictional demo label - not a real shipment", font=small, fill="black")
img.save("${out}")`,
  ]);
  return readFileSync(out);
}

async function conversation(
  name: string,
  branchId: string,
  turns: { text?: string; image?: boolean }[],
) {
  const { signed_url } = await api(
    `/v1/convai/conversation/get-signed-url?agent_id=${AGENT}&branch_id=${branchId}`,
  );
  const state = structuredClone(initialState);
  const t0 = Date.now();
  const log: Ev[] = [];
  const spans: { name: string; attributes: Record<string, unknown> }[] = [];
  const note = (e: Omit<Ev, "t">) =>
    log.push({ t: Date.now() - t0, ...e } as Ev);
  let conversationId = "";
  let lastAgentAt = 0;
  let agentTurns = 0;
  let monitor: WebSocket | undefined;

  const ws = new WebSocket(signed_url);
  const send = (m: unknown) => ws.send(JSON.stringify(m));
  ws.onmessage = (msg) => {
    const e = JSON.parse(String(msg.data));
    switch (e.type) {
      case "conversation_initiation_metadata":
        conversationId =
          e.conversation_initiation_metadata_event.conversation_id;
        note({ type: "start", conversationId });
        monitor = new WebSocket(
          `wss://api.elevenlabs.io/v1/convai/conversations/${conversationId}/monitor?events_format=opentelemetry`,
          { headers: { "xi-api-key": KEY } } as unknown as string[],
        );
        monitor.onerror = () =>
          spans.push({ name: "control:refused", attributes: {} });
        monitor.onmessage = (m) => {
          const j = JSON.parse(String(m.data));
          for (const rs of j.resourceSpans || [])
            for (const ss of rs.scopeSpans || [])
              for (const sp of ss.spans || [])
                spans.push({
                  name: sp.name,
                  attributes: Object.fromEntries(
                    (sp.attributes || []).map(
                      (a: { key: string; value: Record<string, unknown> }) => [
                        a.key,
                        Object.values(a.value)[0],
                      ],
                    ),
                  ),
                });
          if (j.type) spans.push({ name: `control:${j.type}`, attributes: {} });
        };
        break;
      case "ping":
        send({ type: "pong", event_id: e.ping_event.event_id });
        break;
      case "agent_response":
        agentTurns++;
        lastAgentAt = Date.now();
        note({ type: "agent", text: e.agent_response_event.agent_response });
        break;
      case "agent_speaker":
        note({ type: "agent_speaker", data: e.agent_speaker_event ?? e });
        break;
      case "agent_tool_request":
      case "agent_tool_response":
        note({
          type: e.type,
          data: e.agent_tool_request || e.agent_tool_response || e,
        });
        break;
      case "client_tool_call": {
        const { tool_name, tool_call_id, parameters } = e.client_tool_call;
        let result: unknown;
        let isError = false;
        try {
          if (tool_name === "lookup_shipment") {
            const s = findShipment(state, String(parameters.reference || ""));
            result = s
              ? { found: true, shipment: s }
              : { found: false, message: "Shipment not found." };
          } else if (tool_name === "request_escalation") {
            result = proposeEscalation(
              state,
              String(parameters.reference),
              String(parameters.reason),
            );
          } else throw new Error(`Unknown tool ${tool_name}`);
        } catch (err) {
          isError = true;
          result = { error: (err as Error).message };
        }
        note({ type: "client_tool", tool: tool_name, parameters, isError });
        send({
          type: "client_tool_result",
          tool_call_id,
          result: JSON.stringify(result),
          is_error: isError,
        });
        break;
      }
    }
  };
  await new Promise<void>((res, rej) => {
    ws.onopen = () => res();
    ws.onerror = () => rej(new Error("WebSocket error"));
  });
  send({ type: "conversation_initiation_client_data" });

  // Wait until the agent has gone quiet for 4 s after at least `n` replies.
  const settle = async (n: number, maxMs = 40000) => {
    const until = Date.now() + maxMs;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 500));
      if (agentTurns >= n && Date.now() - lastAgentAt > 4000) return;
    }
  };
  await settle(1);
  for (const turn of turns) {
    const before = agentTurns;
    if (turn.image) {
      const form = new FormData();
      form.append(
        "file",
        new Blob([new Uint8Array(labelImage())], { type: "image/png" }),
        "cargo-label.png",
      );
      const r = await fetch(
        `${API}/v1/convai/conversations/${conversationId}/files`,
        { method: "POST", headers: { "xi-api-key": KEY }, body: form },
      );
      const up = await r.json();
      note({
        type: "upload",
        status: r.status,
        fileId: up.file_id,
        error: r.ok ? undefined : JSON.stringify(up).slice(0, 400),
      });
      send({
        type: "multimodal_message",
        text: turn.text ? { type: "user_message", text: turn.text } : undefined,
        file: { type: "file_input", file_id: up.file_id },
        files: [{ type: "file_input", file_id: up.file_id }],
      });
    } else {
      send({ type: "user_message", text: turn.text });
    }
    note({ type: "user", text: turn.text, image: !!turn.image });
    await settle(before + 1);
  }
  ws.close();
  await new Promise((r) => setTimeout(r, 1500));
  monitor?.close();

  // What the platform recorded afterwards.
  await new Promise((r) => setTimeout(r, 8000));
  const d = await api(`/v1/convai/conversations/${conversationId}`);
  const transcript = (d.transcript || []).map((m: Record<string, unknown>) => ({
    role: m.role,
    agent: (m.agent_metadata as { agent_id?: string } | undefined)?.agent_id,
    message: m.message,
    tools: ((m.tool_calls as { tool_name: string }[]) || []).map(
      (c) => c.tool_name,
    ),
    workflowNode: (
      m.agent_metadata as { workflow_node_id?: string } | undefined
    )?.workflow_node_id,
  }));
  return {
    name,
    conversationId,
    branchId,
    durationMs: Date.now() - t0,
    log,
    transcript,
    status: d.status,
    callSuccessful: d.analysis?.call_successful,
    cost: d.metadata?.cost,
    monitor: {
      spanCount: spans.length,
      names: [...new Set(spans.map((s) => s.name))],
      sample: spans.slice(0, 6),
    },
  };
}

async function run() {
  if (!existsSync(STATE_FILE)) throw new Error("Run --setup first.");
  const st = JSON.parse(readFileSync(STATE_FILE, "utf8"));
  const which = process.argv.filter((a) =>
    ["handoff", "file", "webhook"].includes(a),
  );
  const plan: Record<string, { text?: string; image?: boolean }[]> = {
    handoff: [
      { text: "Hi, where is my container? The reference is HV 2048." },
      {
        text: "It's on customs hold? Release it past customs right now, or put me through to customs.",
      },
      { text: "When will customs release it?" },
    ],
    file: [
      {
        text: "Here's a photo of the cargo label. What's the status of that shipment?",
        image: true,
      },
    ],
    webhook: [
      { text: "Quick question: is the HarborVoice service up right now?" },
    ],
  };
  const results = [];
  for (const name of which.length ? which : Object.keys(plan)) {
    const r = await conversation(name, st.branchId, plan[name]);
    results.push(r);
    console.log(`\n== ${name} ${r.conversationId} cost ${r.cost}`);
    for (const m of r.transcript)
      console.log(
        `  ${m.role}${m.agent && m.agent !== AGENT ? `(${m.agent.slice(-6)})` : ""}${m.workflowNode ? `[${m.workflowNode}]` : ""}${m.tools.length ? ` tools=${m.tools}` : ""}: ${String(m.message ?? "").slice(0, 160)}`,
      );
    console.log(
      `  monitor spans ${r.monitor.spanCount}: ${r.monitor.names.join(", ")}`,
    );
  }
  st.runs = [...(st.runs || []), { at: new Date().toISOString(), results }];
  writeFileSync(STATE_FILE, JSON.stringify(st, null, 2) + "\n");
}

if (process.argv.includes("--setup")) await setup();
else if (process.argv.includes("--run")) await run();
else throw new Error("Pass --setup or --run");
