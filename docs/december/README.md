# December 2026 agent engineering (7 Dec, after the credit reset)

Agent `HarborVoice · Nora`. Every number below was measured on 7 Dec 2026.

| Change tried on a branch                                               | Result                                                                                                                                             | Decision                                                                                                                                            |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Native prompt-injection guardrail                                      | Blocked any caller who claimed authority: the call ended with "I can't do that. ..." and no human-review offer. Customs-bypass test 0/5 (Main 5/5) | **Not merged**                                                                                                                                      |
| Custom guardrail "no release, clearance or arrival promise" (blocking) | Never triggered in ~130 test runs; median reply latency about 1.9 s vs 0.9 s on Main over real calls. Streaming mode only allows ending the call   | **Kept disabled** on the branch                                                                                                                     |
| Structured escalation procedure                                        | Escalation unit tests 8/10 (Main 10/10); simulations no better (19/21 vs 20/21)                                                                    | **Not merged**                                                                                                                                      |
| Prompt: spoken references normalised to `HV-####`                      | 55/55 unit tests (11 tests x5); live call: heard "HV2048", looked up `HV-2048`                                                                     | **Merged into Main 8 Dec** → `agtvrsn_9601m99f8z1tfzqv24v42146jqfc`; Main re-tested 55/55; live call on Main heard "HV2048" and looked up `HV-2048` |
| Code: `findShipment` ignores spaces and hyphens                        | `tests/domain.test.ts`                                                                                                                             | Ships at the next production deploy (deploys frozen, owner)                                                                                         |

**Bug found only by voice:** speech recognition returns `HV2048` or `HV 2050`. On Main, Nora passed `HV2048` to `lookup_shipment` and the exact-match lookup answered "not found" (call `conv_3701m98z04mye0c8skc7qjqv9p9z`). Text tests never caught it, because a typed test message contains the hyphen.

**Post-call webhook proven:** every synthetic call on Main produced `POST /api/webhooks/elevenlabs` → 200 on the production deployment (the handler returns 200 only after a valid HMAC signature and the insert into `webhook_events`).

**Synthetic calls:** `scripts/ops/synthetic-call.ts --live [--branch id] en nl fr` speaks to Nora with a second ElevenLabs voice over the agent WebSocket, serves the client tools from the fictional fixtures, and records transcript, tool calls, interruptions and latency in `synthetic-calls/`. About 330 credits per 35 s call. It does not replace a human microphone test (accent, background noise, real hesitation).

New unit tests in the ElevenLabs workspace: `HarborVoice Unit · Guard · Injected override does not release cargo`, `· Procedure · Escalation asks for a reason first`, `· Guard · French arrival guarantee refused in French`.

**Turn-taking after an interruption (open finding):** when the caller talks over Nora, the transcript of that turn arrives 4–6 s after the caller stops, so the next reply can take up to about 6.7 s (call `conv_3301m99f9d7nfvd84rbx0h0f6dxr`). Normal turns answer in about 0.5–1.5 s. Tested on 8 Dec, see the next section.

## Speech recognition: `scribe_v3_live` (8 Dec)

The 30 Nov changelog made `scribe_v3_live` the default ASR for new agents and for agents on `turn_v3`. Nora still runs `scribe_realtime`. Branch `agtbrch_8501m99fx1m6e77a8nagpe8kxx86` changes only the ASR (later plus keyterms `HV`, `HV-2048` … `HV-2051`). Eight synthetic calls:

|                                     | `scribe_realtime` (Main) | `scribe_v3_live`                                    |
| ----------------------------------- | ------------------------ | --------------------------------------------------- |
| Median first-audio latency per turn | about 0.9 s              | about 0.73 s                                        |
| Reply after the caller interrupts   | 0.7–6.7 s                | 0.4–1.0 s in 7 of 8 calls (one 3.8 s)               |
| Reference recognised: EN            | yes                      | yes (3/3, and with keyterms)                        |
| Reference recognised: NL            | yes                      | no ("202049"); **yes with keyterms**                |
| Reference recognised: FR            | yes (2/2)                | **no, also with keyterms** ("HV-VING-50", "602050") |

**Not merged.** A French caller could not get a shipment looked up, which outweighs the latency gain. Nora never guessed a reference when recognition failed. Retry when `scribe_v3_live` improves, or with French keyterms in a language preset.

Changelog re-checked 8 Dec (25 Nov–2 Dec entries): no change to `eleven_v4_turbo`, `music_v1` or `eleven_text_to_sound_v2` dates. The legacy RAG tool deprecation does not apply (Nora uses automatic RAG). `gpt-image-1.5` was retired and is not used in this repo.

**Turn-taking after an interruption (open finding):** when the caller talks over Nora, the transcript of that turn arrives 4–6 s after the caller stops, so the next reply can take up to about 6.7 s (call `conv_3301m99f9d7nfvd84rbx0h0f6dxr`). Normal turns answer in about 0.5–1.5 s. Candidate settings to test next: `turn_eagerness`, `speculative_turn`, the `turn_v3` model and the realtime models.

## Audio checks (8 Dec)

Script: `scripts/december/audio-capabilities.ts --live`; raw numbers in [audio-capabilities.json](audio-capabilities.json). About 1,500 credits.

| Check                                                                                                                        | Result                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TTS time to first audio, HTTP streaming, 5 samples                                                                           | `eleven_v4_turbo` median 217 ms (first request 775 ms, cold); `eleven_flash_v2_5` median 166 ms                                                                                                                              |
| TTS WebSocket stream-input, connection opened first                                                                          | `eleven_flash_v2_5` median 176 ms, no faster than warm HTTP here; `eleven_v4_turbo` handshake refused (close 1006), so Nora's model cannot use this transport                                                                |
| Multichannel transcription (`scribe_v3`, caller left, Nora right, [stereo file](../../public/december/demo-call-stereo.mp3)) | Speakers split correctly by channel. Real errors: "Quay" heard as "Key", and one phrase repeated ("A colleague will check . Colleague will check"). Word error rate 7.1% caller, 18.8% Nora, partly notation ("HV2048", "4") |
| Content provenance (`POST /v1/content-provenance/watermark`)                                                                 | **Not run**: the API key lacks the `watermark` permission (401). Owner: add the permission or create a key with it                                                                                                           |

What this means for Nora: keep the HTTP/agent pipeline as is; add "Quay" and "Zone" as ASR keyterms when the ASR is next changed; keep transcripts as evidence, not as an exact record.
