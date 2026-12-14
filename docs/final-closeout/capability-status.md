# ElevenLabs capability status (current)

Checked 24 November 2026; changelog re-checked 25 November; agent rows updated 8 December after the credit reset; counts updated 9, 10 and 14 December (see [december](../december/README.md)). This file is the **current** view of the 122 rows in the historical [capability matrix](../final-excellence/capability-matrix.json); older matrices are snapshots. Per-item project status lives in [MASTER-COMPLETION-TRACKER.md](MASTER-COMPLETION-TRACKER.md).

## Counts

| Status                                                 | Matrix (10 Nov) |  24 Nov |   9 Dec |  10 Dec | Now (14 Dec) |
| ------------------------------------------------------ | --------------: | ------: | ------: | ------: | -----------: |
| Verified (existing or live)                            |              59 |      63 |      77 |      91 |       **92** |
| Configured, delivery not yet proven (webhooks, alerts) |               2 |       2 |       1 |       2 |            2 |
| Reviewed, owner decision (privacy and retention)       |               0 |       1 |       1 |       1 |            1 |
| Planned / not yet demonstrated                         |              33 |      30 |      17 |       1 |            0 |
| Plan restricted, permission blocked or blocked         |              18 |      18 |      18 |      19 |           19 |
| Submitted for external review                          |               2 |       2 |       2 |       2 |            2 |
| Not applicable, not supported or not verified          |               8 |       6 |       6 |       6 |            6 |
| **Total**                                              |         **122** | **122** | **122** | **122** |      **122** |

Verified since 24 November (14 rows): `postcall`, `tts-ws`, `voice-remix`, `multichannel-stt`, `music-inpaint`, `music-extend`, `flows-agent`, `image-edit`, `audio-native`, `guardrails`, `procedures`, `audio-effects`, `dialogue-ws` and `realtime-models` (guardrails, procedures and the Realtime models were measured on branches and deliberately not merged). On 9 December, of the 98 rows this plan allows, 77 are verified (79%). The 17 still planned are listed in [AFSLUITING-DECEMBER-NL.md](AFSLUITING-DECEMBER-NL.md).

Verified on 10 December (14 rows): `spotlight`, `analytics`, `architect`, `otel`, `speech-engine`, `agent-workflows`, `workflow-code`, `handoff-agent`, `webhook-tools`, `multimodal`, `widget`, `genfm`, `lipsync` and `avatar` ([10 Dec section](../december/README.md#the-last-unused-features-10-dec)). `alerts` is configured but no alert has fired, so it sits with the webhooks under "configured". `monitoring` moved to plan restricted: the API answers `monitoring_enterprise_only`. On 10 December the one row still planned was `dubbing-studio` (no editor for the existing dubs; a new Dubbing v2 dub of 27 s costs 6,088 credits). Of the 97 rows this plan allows, **91 are verified (94%)**.

Honest limits of the 10 December rows: all traffic is synthetic or a developer test; the widget was tested in the dashboard preview, not embedded; the workflow is pushed with the API from versioned code, not with `elevenlabs agents push`; OpenTelemetry went to a local collector, not a hosted backend; image input needs a different LLM than Main uses; GenFM and the lipsync clip have not been listened to by a person.

Changed rows since the matrix:

| Row                     | Was            | Now                                                                                                   |
| ----------------------- | -------------- | ----------------------------------------------------------------------------------------------------- |
| `test-nextreply`        | Planned        | **Verified** — 3 Next Reply tests ([report](agent-unit-tests.md))                                     |
| `test-toolcall`         | Planned        | **Verified** — 5 Tool Call tests with exact parameter checks                                          |
| `probabilistic-testing` | Not verified   | **Verified** — 5 repeats, 40/40                                                                       |
| `python-sdk`            | Not applicable | **Verified** — read-only [Python SDK example](../../examples/python/agent_test_report.py), SDK 2.79.0 |
| `privacy`               | Planned        | **Reviewed, owner decision** — recording on, unlimited retention kept; pilot text matches             |
| `postcall`              | Not verified   | **Verified** — real calls on 7–8 Dec delivered and accepted (200) by the production endpoint          |

## What is still unused, and when

Credits: reset on 7 December 2026 to 121,000 (next reset 7 January 2027); 53,472 used on 7–8 December (67,528 left): agent tests 32,123 (of which 42 conversation simulations 19,095, i.e. 300–600 each; 330 unit-test runs about 13,000, i.e. about 40 each), 19 voice calls 6,832, audio checks about 1,350, creative tools about 13,200. Simulations are the cost driver: run unit tests by default and simulations only before a merge. A 35-second voice call costs about 330. Cost bands are rough: **0** = configuration or read-only, **low** = under ~500 credits, **medium** = ~500–3,000, **high** = over ~3,000. Always read the balance and use estimates before a paid step.

### December, agent engineering (highest value)

| Capability                          | Plan                                                                                                                                                                            | Cost                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Microphone test EN/NL/FR            | **Done as synthetic calls** (EN/NL/FR, interruption, latency); a human test is optional                                                                                         | done                   |
| Post-call webhook delivery          | **Done** — 200 for every call                                                                                                                                                   | done                   |
| Native guardrails                   | **Measured, not merged**: prompt-injection guardrail ended calls of callers claiming authority (0/5); custom no-promise guardrail never triggered but added ~1 s median latency | done                   |
| Structured procedure                | **Measured, not merged**: escalation unit tests 8/10 vs 10/10 without it                                                                                                        | done                   |
| Agent workflows / workflows as code | **Done 10 Dec** on branch `final-features`: shipment desk → customs desk, defined in code                                                                                       | done                   |
| Agent-to-agent handoff              | **Done 10 Dec**: workflow hands an insisting caller to the customs desk agent                                                                                                   | done                   |
| Analytics, Spotlight, Architect     | **Done 10 Dec**: Architect explained the 2.3% success rate; evaluation fixed                                                                                                    | done                   |
| Monitoring and alerts               | **Alerts set 10 Dec** (not fired yet); live monitoring is Enterprise only                                                                                                       | done / plan restricted |
| OpenTelemetry                       | **Done 10 Dec**: 42 spans into a local Vector OTLP collector                                                                                                                    | done                   |
| Widget                              | **Done 10 Dec** in the dashboard preview (text chat, 5-star test rating); not embedded publicly                                                                                 | done                   |
| Realtime models / Speech Engine     | Realtime models measured 9 Dec, not merged; **Speech Engine done 10 Dec** (own rule-based server, 4/4 replies right)                                                            | done                   |
| Multimodal input                    | **Done 10 Dec** on the branch with Gemini; Main's LLM refuses images                                                                                                            | done                   |

### December, audio and creative (portfolio)

Results 8 December: [december/README.md](../december/README.md#creative-tools-8-dec).

| Capability                               | Plan                                                             | Cost          | Result 8 Dec                                                                                                             |
| ---------------------------------------- | ---------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Product Launch template retry            | Text-free product photo ([product-launch.md](product-launch.md)) | high (~5,550) | **Run, gate failed** (invented stopper on the lid); not published                                                        |
| TTS and dialogue WebSockets              | Latency script next to the existing HTTP streaming benchmark     | low           | **Verified** (TTS); `eleven_v4_turbo` refused on stream-input                                                            |
| Multichannel transcription               | Two-speaker stereo recording of a demo call                      | low           | **Verified**; "Quay" heard as "Key"                                                                                      |
| Music inpainting / continuation          | Extend or repair one existing track                              | medium        | **Verified** on attempt 4; listening check open                                                                          |
| Audio effects, voice remix               | One example each                                                 | low           | 3 SFX v3 sounds (`sfx` row); 3 remix previews, none saved, transcripts match the script; speech audio effects not tested |
| Image editing, Flows agent               | One edit of an existing still; one flow built by the agent       | low–medium    | **Verified** (1,656 credits)                                                                                             |
| Lip sync, avatars, Dubbing Studio, GenFM | One short clip each                                              | high          | **10 Dec:** GenFM (1,098) and lipsync with a stock avatar (2,424) done; Dubbing Studio not done (6,088 for a new dub)    |
| Audio Native                             | Narration player on one Learn page                               | low           | **Verified** live (1:12 player, 1,059 credits)                                                                           |

### New since the 10 November matrix (changelog checked 25 November)

| Change                                                                       | What it means here                                                                                                                                                            | Cost   |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `music_v1` removed 31 Jan 2027, `eleven_text_to_sound_v2` removed 1 Mar 2027 | **Done in code:** both dropped from the live generation options; existing sample files stay. Production picks this up at the next deploy (deploys are frozen; owner decision) | 0      |
| Tools as code (SDK 2.79.0, Python and JS)                                    | Define `lookup_shipment` / `request_escalation` in code next to agents-as-code                                                                                                | 0      |
| Hosted MCP: create, test and manage agents                                   | Already used in this project for tests                                                                                                                                        | 0      |
| Eleven Realtime models for agents                                            | Part of the December latency comparison                                                                                                                                       | medium |
| More redaction entity types                                                  | Redaction stays plan restricted on Creator                                                                                                                                    | —      |
| Content Provenance API (beta)                                                | Check one of our generated files against the ElevenLabs watermark                                                                                                             | low    |
| Lower Speech to Text prices                                                  | Makes multichannel and realtime transcription tests cheaper in December                                                                                                       | —      |

### Needs an owner decision (no credits)

| Item                              | Why it waits                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Server/webhook tools              | **Done 10 Dec**: read-only tool on the public `/api/status`; no new endpoint was needed                                               |
| Publish AgentOps Kit to npm       | Public release under your name                                                                                                        |
| ElevenLabs Startup Grant          | For startups under 25 employees; requires applying as a company and accepting the [grant terms](https://elevenlabs.io/startup-grants) |
| Pilot, workshop, paying customers | Needs real people                                                                                                                     |
| Capability Explorer page          | Optional new site section built from this file and the JSON matrix                                                                    |

### Not possible on this account

Plan restricted or permission blocked: instant and professional voice cloning (own recording and verification), Studio/Templates/Image-Video/Ads APIs, code tools, MCP tools inside agents, telephony, WhatsApp/Slack channels, human transfer, zero retention, redaction, private deployments, service accounts, SSO. These need a higher plan or provider approval; none is pursued without your decision.

Verified on 14 December: `dubbing-studio` (edit, regenerate and render in the web editor; the editing APIs are closed to this workspace). Of the 97 rows this plan allows, **92 are verified (95%)**; nothing is left in "planned". The Studio API stays sales-restricted even with the Projects write permission.
