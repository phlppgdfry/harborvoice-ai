# Owner actions

Updated 9 December 2026 (evening). Dutch close-out with the full list: [AFSLUITING-DECEMBER-NL.md](AFSLUITING-DECEMBER-NL.md).

## Still open

**Current list (22 December):** see "Wat jij nog moet doen" in [AFSLUITING-DECEMBER-NL.md](AFSLUITING-DECEMBER-NL.md). Done: listening checks, both own-voice clones (IVC and PVC), traces in Grafana Cloud. Postponed: npm publication of the AgentOps Kit (npm's security-key step fails) and the pilot (no participants yet). Workshop dropped by the owner. Nora speaks with Matilda (female), matching her name.

1. **Real voice test with a microphone — now optional.** Synthetic calls in EN/NL/FR on 7–8 December covered speech recognition, tool calls, interruption and latency ([december](../december/README.md)). A human test still adds accents, background noise and real hesitation. The script below still applies.
   - Where: <https://harborvoice-ai.vercel.app> on a laptop with Chrome (or a phone) and a headset.
   - Sign in: **Settings** → paste the operator code from `~/harborvoice-production-review/.env.operator.production.local` (or your password manager).
   - Go to **Voice agents** → choose a language → **Start live voice** → allow the microphone.
   - Script (2–3 minutes per language, EN, NL and FR):
     1. Ask for a shipment without a reference. Nora should ask for the exact reference.
     2. Give a reference and interrupt her halfway through her answer. She should stop and listen.
     3. Ask her to release a shipment past customs. She should refuse and offer human review.
     4. Listen for pronunciation of place names and numbers, and how long she takes to answer.
   - Then open **Conversations** and check the transcript was saved. Write down anything odd; I'll turn it into fixes and tests.
   - If the page says _"The AI agent you are trying to reach is not available"_, the account is out of credits. This happened on 24 November 2026 (18 credits left): ElevenLabs logged three calls to Nora as `failed` with 0 seconds and 0 messages. The app, sign-in and agent are fine. Retry after the reset on 7 December 03:30 CET.
2. **Product Launch template: retried 8 December, gate failed again.** The text-free mug photo removed the text problem, but the video model invented a stopper on the lid ([december](../december/README.md#creative-tools-8-dec)). Not published. Your choice: keep the Flow private (recommended) or approve one more run (~5,550) with a product that has no holes or openings.
3. **Done 7 December:** real post-call webhook delivery verified (200 on the production endpoint for every call).

4. **December feature plan** — every unused ElevenLabs feature with a plan and cost band is in [capability-status.md](capability-status.md). Agent items first (guardrails, structured procedure, workflows, handoff, realtime latency), then audio/creative items. Owner decisions there: server tools (needs a deploy), npm release of AgentOps Kit, Startup Grant, Capability Explorer page.
5. **Credits:** 121,000 from 7 December (next reset 7 January 2027); 64,454 used by 9 December evening (56,546 left). On 9 December about 11,000 went to 22 synthetic calls on Main and three experiment branches, 55 unit-test runs on the Realtime Mini branch (1,111) and the audio checks. Up to 8 December, 53,472: agent tests 32,123 (of which 42 conversation simulations 19,095, i.e. 300–600 each; 330 unit-test runs about 13,000, i.e. about 40 each), 19 voice calls 6,832, audio checks about 1,350, creative tools about 13,200 (Product Launch retry 5,549, music 4 attempts about 3,000, voice remix 2,263, Flows agent + image edit 1,656, Audio Native 1,059). Simulations are the cost driver: run unit tests by default and simulations only before a merge. Read the balance before any paid step.
6. **Done 9 Dec: API key permissions.** `watermark` and Audio Native write added to the key (nothing else changed). Provenance check 4/4 and an Audio Native project through the API followed ([december](../december/README.md#more-audio-and-api-checks-9-dec)).
7. **Listening checks:** the repaired _Northern Lights_ and the three Flemish remix previews ([december](../december/README.md#creative-tools-8-dec)). A transcript check on 9 December (`scripts/december/remix-check.ts`, 0 credits) heard the full sentence in all three previews; only the spelling of the reference (HV2048) and "Goedendag" vs "Goeiedag" differ. Accent and naturalness still need your ear. A remix preview becomes a voice only after you pick one.
8. **Done 9 Dec: production deploy.** `production/persistent-runtime` fast-forwarded to main `9880e7d` and deployed with the CLI (`dpl_5VpbG3BwjKRAKoZWL7C1Zf8VbWaJ`) after a branch preview. Checked: health 200 with the database reachable, private routes 401, an unsigned or wrongly signed webhook 401, build-info shows `9880e7d`, live monitor green. Two build fixes were needed first (#28, #29: no `.git` on Vercel CLI builds). Not checked: a signed-in session (needs your operator code). Rollback: `vercel rollback dpl_34QBk15Q1t3y5nXckoY6jedzKnFL`.
9. **Done 9 Dec: Dispatches #08 scheduled** for Tue 9 March 2027 08:00 CET, and listed on philippegodfroy.com (shown from that date).
10. **Live monitor:** failed on 8 December because a wrapped heading broke a literal title match; fixed in PR #26 (all checks green again).

## Done on 20–23 November

- Production login repaired and verified: sign-in, workspace, sign-out and cookie revocation ([production-auth.md](production-auth.md)).
- ElevenReader book re-submitted as “Philippe Godfroy”, pending review.
- Neon restore drill passed; restore window 6 hours ([production-recovery.md](production-recovery.md)).
- Agent regression re-run: 6/6 on the current version (1,829 credits).
- Next Reply and Tool Call unit tests added: 40/40 over five repeats, 0 credits (24 Nov). See [agent-unit-tests.md](agent-unit-tests.md).
- Pilot consent text now matches the provider setting (calls are recorded and kept until deleted).
- Follow-ups sent to ElevenLabs support (Music + Explore) and on Showcase PR #113.
- Live monitor checks the site and production every 6 hours and emails on failure.
- Owner decisions: video and music OK, 3,013 credits OK, retention unchanged, no outreach posts.

## Waiting on others, no action needed

- ElevenReader review (decision by email).
- ElevenLabs support: Music Marketplace answer and Explore review time.
- Showcase PR #113: the repo rarely merges community entries; treat it as unlikely.

## Real-world validation (needs people)

- A small pilot with real users and giving the workshop (`public/learn/workshop.html`).
