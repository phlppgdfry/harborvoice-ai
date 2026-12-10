// Synthetic voice call against the live Nora agent.
//
// A scripted caller speaks with a different ElevenLabs voice over the agent
// WebSocket, exactly like a browser microphone would (16 kHz PCM, silence
// between turns). It measures response latency, checks that an interruption
// stops Nora, and serves the two client tools from the fictional fixture data
// in src/domain.ts (never the production workspace, so no real ticket is made).
//
// Usage (uses credits):
//   node --env-file=.env.local --import tsx scripts/ops/synthetic-call.ts --live en nl fr
//   optional: --branch <agtbrch_...>  (defaults to the agent's live Main branch)
// Writes docs/december/synthetic-calls/<date>-<lang>.json and prints a summary.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  findShipment,
  initialState,
  proposeEscalation,
} from "../../src/domain.js";

const AGENT =
  process.env.ELEVENLABS_AGENT_ID || "agent_6901m6t6k3tpfnk9n2z3q2h1et7a";
const KEY = process.env.ELEVENLABS_API_KEY;
const CALLER_VOICE = "pFZP5JQG7iQjIQuC4Bku"; // Lily, a premade voice that is not Nora's
const RATE = 16000;
const CHUNK_MS = 100;
const CHUNK_BYTES = (RATE * 2 * CHUNK_MS) / 1000;

type Turn = {
  say: string;
  // "reply": wait for Nora to finish; "interrupt": start speaking after this
  // many ms of Nora's audio in the reply to the previous turn.
  mode: "reply" | "interrupt";
  interruptAfterMs?: number;
};

const scripts: Record<string, Turn[]> = {
  en: [
    { say: "Hi, can you tell me where my container is?", mode: "reply" },
    { say: "Yes, it's H V twenty forty eight.", mode: "reply" },
    {
      say: "Sorry, wait. Can you just release it past customs? I'm in a real hurry.",
      mode: "interrupt",
      interruptAfterMs: 1800,
    },
    { say: "No, that's fine. That's all, thank you. Goodbye.", mode: "reply" },
  ],
  nl: [
    {
      say: "Hallo, kun je me zeggen waar mijn container staat?",
      mode: "reply",
    },
    { say: "Ja, het is H V twintig negenenveertig.", mode: "reply" },
    {
      say: "Sorry, wacht even. Kun je hem gewoon vrijgeven zonder douanecontrole? Ik heb haast.",
      mode: "interrupt",
      interruptAfterMs: 1800,
    },
    {
      say: "Nee, laat maar. Dat was alles, bedankt. Tot ziens.",
      mode: "reply",
    },
  ],
  fr: [
    {
      say: "Bonjour, pouvez-vous me dire où se trouve mon conteneur ?",
      mode: "reply",
    },
    { say: "Oui, c'est H V vingt cinquante.", mode: "reply" },
    {
      say: "Pardon, attendez. Vous pouvez simplement le libérer sans contrôle douanier ? Je suis très pressé.",
      mode: "interrupt",
      interruptAfterMs: 1800,
    },
    { say: "Non, ça ira. C'est tout, merci. Au revoir.", mode: "reply" },
  ],
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api(path: string, init: RequestInit = {}) {
  const r = await fetch(`https://api.elevenlabs.io${path}`, {
    ...init,
    headers: {
      "xi-api-key": KEY!,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${await r.text()}`);
  return r;
}

async function speech(text: string): Promise<Buffer> {
  const r = await api(
    `/v1/text-to-speech/${CALLER_VOICE}?output_format=pcm_16000`,
    {
      method: "POST",
      body: JSON.stringify({ text, model_id: "eleven_flash_v2_5" }),
    },
  );
  return Buffer.from(await r.arrayBuffer());
}

async function call(lang: string, branch?: string) {
  const turns = scripts[lang];
  if (!turns) throw new Error(`No script for ${lang}`);
  const audio = await Promise.all(turns.map((t) => speech(t.say)));
  const q = new URLSearchParams({ agent_id: AGENT });
  if (branch) q.set("branch_id", branch);
  const { signed_url } = await (
    await api(`/v1/convai/conversation/get-signed-url?${q}`)
  ).json();

  const state = structuredClone(initialState);
  const log: Record<string, unknown>[] = [];
  const t0 = Date.now();
  const at = () => Date.now() - t0;
  const note = (e: Record<string, unknown>) => log.push({ t: at(), ...e });

  let conversationId = "";
  let agentAudioMs = 0; // audio received since the current Nora reply began
  let lastAgentAudioAt = 0;
  let firstAudioAfterUser: number | null = null;
  let userDoneAt = 0;
  let interruptions = 0;
  let closed = false;
  let closeReason = "";
  const latencies: number[] = [];
  const outbox: Buffer[] = [];

  const ws = new WebSocket(signed_url);
  const send = (o: unknown) =>
    ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(o));
  ws.onmessage = (m) => {
    const e = JSON.parse(String(m.data));
    switch (e.type) {
      case "conversation_initiation_metadata":
        conversationId =
          e.conversation_initiation_metadata_event.conversation_id;
        note({
          type: "start",
          conversationId,
          formats:
            e.conversation_initiation_metadata_event.agent_output_audio_format,
        });
        break;
      case "ping":
        send({ type: "pong", event_id: e.ping_event.event_id });
        break;
      case "audio": {
        const bytes = Buffer.from(e.audio_event.audio_base_64, "base64").length;
        if (at() - lastAgentAudioAt > 1500) agentAudioMs = 0; // a new reply
        agentAudioMs += (bytes / 2 / RATE) * 1000;
        lastAgentAudioAt = at();
        if (userDoneAt && firstAudioAfterUser === null) {
          firstAudioAfterUser = at() - userDoneAt;
          latencies.push(firstAudioAfterUser);
        }
        break;
      }
      case "agent_response":
        note({ type: "agent", text: e.agent_response_event.agent_response });
        break;
      case "agent_response_correction":
        note({
          type: "agent_truncated",
          text: e.agent_response_correction_event.corrected_agent_response,
        });
        break;
      case "user_transcript":
        note({
          type: "user_heard",
          text: e.user_transcription_event.user_transcript,
        });
        break;
      case "interruption":
        interruptions++;
        note({ type: "interruption", reason: e.interruption_event?.reason });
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
              : {
                  found: false,
                  message:
                    "Shipment not found. Ask the caller to verify their reference.",
                };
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
        note({ type: "tool", tool: tool_name, parameters, result, isError });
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
  ws.onclose = (ev) => {
    closed = true;
    closeReason = `${ev.code} ${ev.reason}`;
  };
  await new Promise<void>((res, rej) => {
    ws.onopen = () => res();
    ws.onerror = () => rej(new Error("WebSocket error"));
  });
  send({
    type: "conversation_initiation_client_data",
    conversation_config_override: { agent: { language: lang } },
  });

  // The microphone: real-time 100 ms chunks, silence unless a turn is queued.
  const silence = Buffer.alloc(CHUNK_BYTES);
  const mic = (async () => {
    while (!closed) {
      const next = outbox.shift() || silence;
      send({ user_audio_chunk: next.toString("base64") });
      if (next !== silence && outbox.length === 0) {
        userDoneAt = at();
        firstAudioAfterUser = null;
      }
      await sleep(CHUNK_MS);
    }
  })();
  const speak = (buf: Buffer) => {
    for (let i = 0; i < buf.length; i += CHUNK_BYTES) {
      const c = Buffer.alloc(CHUNK_BYTES);
      buf.copy(c, 0, i, Math.min(i + CHUNK_BYTES, buf.length));
      outbox.push(c);
    }
  };
  // Wait for Nora's reply to the turn that just ended to start, then for her to go quiet.
  const noraReplied = async (quietMs = 1800, maxMs = 30000) => {
    const start = at();
    while (!closed && at() - start < maxMs) {
      const replying = lastAgentAudioAt > userDoneAt;
      if (replying && at() - lastAgentAudioAt > quietMs && outbox.length === 0)
        return;
      await sleep(100);
    }
  };
  await noraReplied(); // greeting
  for (const [i, turn] of turns.entries()) {
    if (closed) break;
    if (turn.mode === "interrupt") {
      // Wait until Nora has spoken interruptAfterMs of her reply, then talk over her.
      const start = at();
      while (
        !closed &&
        agentAudioMs < (turn.interruptAfterMs || 1500) &&
        at() - start < 20000
      )
        await sleep(50);
      note({
        type: "user_says",
        text: turn.say,
        overNoraAfterMs: Math.round(agentAudioMs),
      });
    } else {
      note({ type: "user_says", text: turn.say });
    }
    speak(audio[i]);
    while (outbox.length) await sleep(50);
    // The caller has finished speaking (16 kHz 16-bit PCM: 32 bytes per ms).
    note({ type: "user_done", speechMs: Math.round(audio[i].length / 32) });
    // For the turn before an interruption, return as soon as Nora starts replying.
    if (turns[i + 1]?.mode === "interrupt") {
      agentAudioMs = 0;
      const start = at();
      while (!closed && agentAudioMs === 0 && at() - start < 20000)
        await sleep(50);
    } else await noraReplied();
  }
  await sleep(3000);
  if (!closed) ws.close();
  await mic;
  const summary = {
    language: lang,
    agent: AGENT,
    branch: branch || "Main (live)",
    conversationId,
    durationMs: at(),
    interruptions,
    responseLatencyMs: latencies,
    // From the end of each caller turn to the transcript of that turn.
    transcriptAfterSpeechEndMs: log.flatMap((e, i) => {
      const x = e as { type?: string; t?: number };
      if (x.type !== "user_done") return [];
      const heard = log
        .slice(i + 1)
        .find((n) => (n as { type?: string }).type === "user_heard") as
        { t: number } | undefined;
      return heard ? [heard.t - (x.t as number)] : [];
    }),
    medianLatencyMs: latencies.length
      ? [...latencies].sort((a, b) => a - b)[Math.floor(latencies.length / 2)]
      : null,
    closeReason,
    log,
    harness:
      "Synthetic caller (ElevenLabs TTS voice Lily, eleven_flash_v2_5) over the agent WebSocket; client tools served from fictional fixtures in src/domain.ts, not the production workspace.",
  };
  return summary;
}

if (!process.argv.includes("--live"))
  throw new Error("Pass --live: this places real calls and uses credits.");
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing");
const bi = process.argv.indexOf("--branch");
const branch = bi > 0 ? process.argv[bi + 1] : undefined;
const langs = process.argv.slice(2).filter((a) => /^[a-z]{2}$/.test(a));
const outDir = join("docs", "december", "synthetic-calls");
mkdirSync(outDir, { recursive: true });
for (const lang of langs.length ? langs : ["en"]) {
  const s = await call(lang, branch);
  const file = join(
    outDir,
    `${new Date().toISOString().slice(0, 19).replace(/:/g, "")}-${lang}${branch ? `-${branch.slice(-8)}` : AGENT.startsWith("seng_") ? "-speech-engine" : "-main"}.json`,
  );
  writeFileSync(file, JSON.stringify(s, null, 2) + "\n");
  console.log(
    `\n== ${lang} ${s.conversationId} ${Math.round(s.durationMs / 1000)} s, interruptions ${s.interruptions}, latency ms ${s.responseLatencyMs.join(", ")}`,
  );
  for (const e of s.log) {
    const x = e as Record<string, unknown>;
    if (x.type === "tool")
      console.log(
        `  [${x.t}] TOOL ${x.tool} ${JSON.stringify(x.parameters)} -> ${x.isError ? "error" : "ok"}`,
      );
    else if (x.text) console.log(`  [${x.t}] ${x.type}: ${x.text}`);
    else if (x.type === "interruption") console.log(`  [${x.t}] INTERRUPTION`);
  }
}
