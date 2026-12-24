# Source mapping and design decisions

This intentionally small public-facing artifact draws from reviewed code and documentation in the private ThePMNow repository. It does not replicate the production system, its database, customer data, or full source code.

| Original component (private) | Showcase representation | Differences |
| --- | --- | --- |
| Entity investigation gateway and semantic knowledge contracts | `src/evidence.ts`, `src/agent.ts` | Local pre-normalized fixture records and opaque handles. No SQL, embeddings, actual source extraction, external tools or real model. |
| Operational intervention policy | `src/policy.ts` | Reduced decision set and example dependency rule; no proprietary full obligation logic. |
| Runtime and continuous inference budget | `src/budget.ts` | In-memory model/tool counters; hypothetical reservations, no provider billing or durable state. |
| Runtime reservation validation | `src/reservation-excerpt.ts` | Direct dependency-free validation excerpt, reformatted, with database calls and internal operational code removed. |
| Human intervention / report review | `src/review.ts` | Version-bound internal review example; no real authorization or durable receipt store. |
| Private model-directed replay contract and frozen-source validation | `src/excerpts/structured-reasoning.ts` | Selected validation functions adapted to standalone synthetic inputs; evidence hashes and exact ranges are checked, original prompt/rubric/ranking/transport excluded. |
| Private replay token and cost reservation class | `src/excerpts/replay-budget.ts` | Direct adapted class with TypeScript constructor made Node-compatible. No provider, real rate card, durable usage ledger or actual billing. |
| Calibration comparison and remediation gate | `src/excerpts/calibration-gate.ts` | Aggregate-only reduction of completion, correctness, safety, known-cost and newly introduced discrepancy checks; does not reproduce the private adjudication system. |
| Offline evaluation and benchmark comparison | `fixtures/scenarios.ts`, `src/evaluate.ts`, `tests/` | Newly authored fictional fixtures; no historical labels, source data or private telemetry. |

The original source architecture is based on a single application-owned orchestration control plane, a bounded reasoning gateway, explicit retrieved evidence, deterministic disposition rules, and separate approval and delivery authority. Later private implementation work includes isolated investigation and intervention paths and benchmark harnesses; their implementation milestones do not establish production activation or business impact.

The showcase is a newly assembled derivative reference, not a contemporaneous snapshot of original implementation history. The full private project remains the source of truth. No original Git history or private source identifiers are copied.
