// Nora's phone voice (16 Dec 2026): Nora is a woman in every language preset
// ("assistante", "Assistentin"), but since November both Nora agents spoke with
// Eric, a male premade voice. This switches them to Matilda (female premade,
// the voice already used for Nora in the lipsync video). Ruben on the customs
// desk is a man and keeps Eric.
//   node --env-file=.env.local --import tsx scripts/december/nora-voice.ts          (check only)
//   node --env-file=.env.local --import tsx scripts/december/nora-voice.ts --live   (apply)
import { writeFileSync } from "node:fs";

const KEY = process.env.ELEVENLABS_API_KEY!;
const H = { "xi-api-key": KEY, "content-type": "application/json" };
const API = "https://api.elevenlabs.io";
const ERIC = "cjVigY5qzO86Huf0OWal";
const MATILDA = "XrExE9yKIg1WjnnlVkGX";

const agents = [
  {
    id: "agent_6901m6t6k3tpfnk9n2z3q2h1et7a",
    persona: "Nora",
    gender: "female",
    want: MATILDA,
  },
  {
    id: "agent_8101m6vpg98dfwws14ng5nm6myws",
    persona: "Nora (visitor trial)",
    gender: "female",
    want: MATILDA,
  },
  {
    id: "agent_7501m9f46tteet4t8x9e8vpx7bb6",
    persona: "Ruben (customs desk)",
    gender: "male",
    want: ERIC,
  },
];

const voiceGender = async (id: string) =>
  ((await (await fetch(`${API}/v1/voices/${id}`, { headers: H })).json()).labels
    ?.gender ?? "unknown") as string;

const out: any[] = [];
for (const a of agents) {
  const before = await (
    await fetch(`${API}/v1/convai/agents/${a.id}`, { headers: H })
  ).json();
  const was = before.conversation_config.tts.voice_id as string;
  let now = was;
  if (was !== a.want && process.argv.includes("--live")) {
    const r = await fetch(`${API}/v1/convai/agents/${a.id}`, {
      method: "PATCH",
      headers: H,
      body: JSON.stringify({
        conversation_config: { tts: { voice_id: a.want } },
      }),
    });
    const j = await r.json();
    if (!r.ok)
      throw new Error(
        `${a.persona}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`,
      );
    now = j.conversation_config.tts.voice_id;
  }
  const gender = await voiceGender(now);
  out.push({
    agent: a.id,
    name: before.name,
    persona: a.persona,
    personaGender: a.gender,
    voiceBefore: was,
    voiceNow: now,
    voiceGender: gender,
    match: gender === a.gender,
  });
}
console.table(
  out.map(({ persona, personaGender, voiceGender, match }) => ({
    persona,
    personaGender,
    voiceGender,
    match,
  })),
);
if (process.argv.includes("--live"))
  writeFileSync(
    "docs/december/nora-voice.json",
    JSON.stringify(
      { changedAt: new Date().toISOString(), agents: out },
      null,
      1,
    ) + "\n",
  );
if (out.some((o) => !o.match)) process.exitCode = 1;
