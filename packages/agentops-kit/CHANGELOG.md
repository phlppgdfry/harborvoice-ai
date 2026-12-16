# Changelog

## 0.1.0 — unreleased candidate

Configuration redaction/fingerprints/diff, heuristic validation, explicit fixture transport, repeated evaluation, regression comparison, Wilson utility, conservative budget calculator, JSON/Markdown/HTML evidence and CLI. Official SDK configuration read and guarded native-test submit/read adapters tested with mocks. No account-wide guard implementation, native result mapper or paid execution, registry publication or distributed spending lock.

## 0.2.0 — 2026-12-16

First release on npm (same code as the release candidate below, plus package metadata).

### Release candidate notes

- Import native test receipts offline with explicit invocation/agent/branch/test mapping, duplicate detection, missing-cost preservation and metadata-only export. No spending hold is settled.
- Add optional ordered tool-argument and exact structured-fact assertions, with failure dimensions in evidence.
- Retain the external account-wide guard requirement. No registry publication or provider dispatch in this release candidate.
