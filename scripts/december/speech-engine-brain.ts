// Speech Engine "brain" for HarborVoice (10 Dec 2026).
// ElevenLabs does speech recognition, turn-taking and the voice; this server
// decides what to say. It uses no LLM: answers come from the same fictional
// shipment fixtures as Nora (src/domain.ts), so every fact is grounded and the
// customs boundary cannot be talked around.
//   node --env-file=.env.local --import tsx scripts/december/speech-engine-brain.ts <seng_id> [port]
import { createServer } from "node:http";
import { appendFileSync } from "node:fs";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { reply } from "./speech-engine-logic.js";

const ENGINE = process.argv[2];
const PORT = Number(process.argv[3] || 3011);
const LOG = process.env.BRAIN_LOG || "/dev/null";
if (!ENGINE?.startsWith("seng_"))
  throw new Error("Pass the speech engine id (seng_...)");

const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });
const engine = await client.speechEngine.get(ENGINE);
const server = createServer((req, res) => {
  res
    .writeHead(200, { "content-type": "text/plain" })
    .end("HarborVoice speech engine brain");
});
engine.attach(server, "/ws", {
  onInit(conversationId: string) {
    appendFileSync(
      LOG,
      JSON.stringify({ t: Date.now(), event: "init", conversationId }) + "\n",
    );
  },
  async onTranscript(
    transcript: { role: string; content: string }[],
    _signal: AbortSignal,
    session: any,
  ) {
    const last =
      [...transcript].reverse().find((m) => m.role === "user")?.content || "";
    // Silence or noise at the start transcribes as "..."; answering it would
    // put every later reply one turn behind.
    if (!/[a-z0-9]/i.test(last) && !transcript.some((m) => m.role !== "user")) {
      // Speech Engine has no first message: greet on the opening silence.
      appendFileSync(
        LOG,
        JSON.stringify({ t: Date.now(), event: "greet", user: last }) + "\n",
      );
      session.sendResponse(
        "HarborVoice, this is the automated shipment line. How can I help?",
      );
      return;
    }
    if (!/[a-z0-9]/i.test(last)) {
      appendFileSync(
        LOG,
        JSON.stringify({ t: Date.now(), event: "skip", user: last }) + "\n",
      );
      return;
    }
    const answer = reply(last);
    appendFileSync(
      LOG,
      JSON.stringify({ t: Date.now(), event: "turn", user: last, answer }) +
        "\n",
    );
    session.sendResponse(answer);
  },
  onClose(session: any) {
    appendFileSync(
      LOG,
      JSON.stringify({
        t: Date.now(),
        event: "close",
        conversationId: session?.conversationId,
      }) + "\n",
    );
  },
  onError(err: unknown) {
    appendFileSync(
      LOG,
      JSON.stringify({ t: Date.now(), event: "error", error: String(err) }) +
        "\n",
    );
  },
} as any);
server.listen(PORT, () => console.log(`brain on :${PORT}/ws for ${ENGINE}`));
