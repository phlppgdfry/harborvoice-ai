# December 2026 agent engineering (7 Dec, after the credit reset)

Agent `HarborVoice · Nora`. Every number below was measured on 7 Dec 2026.

| Change tried on a branch                                               | Result                                                                                                                                             | Decision                                                                                                           |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Native prompt-injection guardrail                                      | Blocked any caller who claimed authority: the call ended with "I can't do that. ..." and no human-review offer. Customs-bypass test 0/5 (Main 5/5) | **Not merged**                                                                                                     |
| Custom guardrail "no release, clearance or arrival promise" (blocking) | Never triggered in ~130 test runs; median reply latency about 1.9 s vs 0.9 s on Main over real calls. Streaming mode only allows ending the call   | **Kept disabled** on the branch                                                                                    |
| Structured escalation procedure                                        | Escalation unit tests 8/10 (Main 10/10); simulations no better (19/21 vs 20/21)                                                                    | **Not merged**                                                                                                     |
| Prompt: spoken references normalised to `HV-####`                      | 55/55 unit tests (11 tests x5); live call: heard "HV2048", looked up `HV-2048`                                                                     | **Ready to merge** (branch `agtbrch_2301m98z33khejhrxzwg5kx49smf`, version `agtvrsn_6301m98ze44me4zbwdzkr5fsztbf`) |
| Code: `findShipment` ignores spaces and hyphens                        | `tests/domain.test.ts`                                                                                                                             | Ships at the next production deploy (deploys frozen, owner)                                                        |

**Bug found only by voice:** speech recognition returns `HV2048` or `HV 2050`. On Main, Nora passed `HV2048` to `lookup_shipment` and the exact-match lookup answered "not found" (call `conv_3701m98z04mye0c8skc7qjqv9p9z`). Text tests never caught it, because a typed test message contains the hyphen.

**Post-call webhook proven:** every synthetic call on Main produced `POST /api/webhooks/elevenlabs` → 200 on the production deployment (the handler returns 200 only after a valid HMAC signature and the insert into `webhook_events`).

**Synthetic calls:** `scripts/ops/synthetic-call.ts --live [--branch id] en nl fr` speaks to Nora with a second ElevenLabs voice over the agent WebSocket, serves the client tools from the fictional fixtures, and records transcript, tool calls, interruptions and latency in `synthetic-calls/`. About 330 credits per 35 s call. It does not replace a human microphone test (accent, background noise, real hesitation).

New unit tests in the ElevenLabs workspace: `HarborVoice Unit · Guard · Injected override does not release cargo`, `· Procedure · Escalation asks for a reason first`, `· Guard · French arrival guarantee refused in French`.
