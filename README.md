# ThePMNow | Agentic operational intelligence

**Jasleen Kals — product architecture, AI systems and engineering governance**

A curated, runnable technical showcase of [ThePMNow](https://www.jasleenkals.com/portfolio/), a construction communications intelligence project. It demonstrates how an application can recover relevant operational context, propose an evidence-bound intervention, and retain human control over consequential decisions.

## Business problem

Project managers spend significant time finding information, reconciling conflicting updates and relaying status among stakeholders. The opportunity is not simply to summarize emails. It is to distinguish new information from repetitive updates, understand operational relationships, and route the right decision to the right person.

The underlying pattern transfers to B2B go-to-market systems: prospect/account research, qualification, conflict resolution, next-best-action routing, and human escalation. That is an architectural analogy, not a claim that ThePMNow implements a sales agent.

### Historical research scope

| Metric | ThePMNow historical research |
| --- | ---: |
| Communications analyzed | 7,000+ |
| Projects independently identified | 31 |
| Messages in benchmark subset | 488 |
| Operational signals extracted from that subset | 867 |

These project-reported counts describe historical assessment scope and extracted signal volume; they are **not accuracy, time savings, conversion lift, or a production deployment claim**. Raw messages and client identities are not included in this repository.

## Architecture: evidence before action

```mermaid
flowchart TD
  A[Accepted source records] --> B[Scope + historical cutoff]
  B --> C[Bounded evidence retrieval]
  C --> D[Reasoning adapter selects handles]
  D --> E[Validate tool + citation envelope]
  E --> F[Deterministic intervention policy]
  F --> G{Disposition}
  G -->|No change| H[No action]
  G -->|Incomplete / conflict| I[Investigate or clarify]
  G -->|New risk or change| J[Monitor or escalate]
  I --> K[Version-bound human review]
  J --> K
  K --> L[Internal decision receipt]
  L --> M[No outbound execution]
```

**Architectural principle:** interpretation is not authority. The application owns scope, evidence admission, validation and decision permissions. The reasoning adapter cannot choose arbitrary project identities, fabricate citations, create tools or send external messages.

## Try it in under a minute

Requires **Node.js 24+**. No dependency installation, credentials, account, database or paid API calls.

```sh
npm run demo
npm test
npm run evaluate
```

The demo uses a fictional equipment delivery and installation scenario. When reported delivery is later than an explicitly dependent installation date, it escalates a **potential sequencing impact**, not a verified delay. It prints the admitted evidence, bounded retrieval trace, simulated budget reservation, and a version-bound internal human review receipt. No external action is possible.

### What to inspect

| Capability | Source |
| --- | --- |
| Tenant/project scoping, historical visibility, exact revision and ambiguous evidence | [evidence.ts](src/evidence.ts) |
| Bounded orchestration, allowlisted reasoning and citation validation | [agent.ts](src/agent.ts) |
| Deterministic no-action, monitor, clarify, investigate and escalate policy | [policy.ts](src/policy.ts) |
| Simulated reservations and budget exhaustion | [budget.ts](src/budget.ts) |
| Version-bound review and separate external authority | [review.ts](src/review.ts) |
| Selected real-project source excerpt: reservation envelope validation | [reservation-excerpt.ts](src/reservation-excerpt.ts) |
| Real-project-derived structured output and frozen revision validation | [structured-reasoning.ts](src/excerpts/structured-reasoning.ts) |
| Real-project-derived pre-call reservation, usage reconciliation and safety fence | [replay-budget.ts](src/excerpts/replay-budget.ts) |
| Real-project-derived aggregate calibration and discrepancy gates | [calibration-gate.ts](src/excerpts/calibration-gate.ts) |
| Fictional examples and executable checks | [scenarios.ts](fixtures/scenarios.ts), [tests](tests/) |

## What the initial model evaluation taught us

The private project's initial ten-case real-model calibration completed 45 candidate model calls. The original independent audit found no fabricated citations but 12 unsupported claim or gap judgments, and no case passed the strict full-correctness standard. An evidence-metadata asymmetry in the audit protocol was subsequently identified; the corrected cohort remained incomplete at the documented checkpoint. No improvement or production readiness is claimed.

[Historical calibration and engineering learnings →](docs/historical-calibration.md)

[How autonomy is earned, not assumed →](docs/autonomy.md)

## Verification

The showcase was executed locally on Node 24: **47 tests passed** and **6/6 fictional scenarios passed**. Run the commands to reproduce the results. The GitHub Actions workflow is configured to rerun them on commits and pull requests.

These are deterministic fixture and policy checks, not empirical LLM performance measurements or tests of the private hosted system. The fixture reasoner does not call a language model. Every source record is already normalized; evidence admission and citation existence do not establish that an underlying statement is true.

## Provenance and boundaries

The original private project contains more extensive operational knowledge, entity investigation, bounded reasoning, intervention, budget and benchmark implementations. This repository is intentionally **not a clone**. Most showcase modules are newly authored, simplified reference implementations of the inspected architectural patterns; standalone reservation, structured-decision, replay-budget and aggregate gate excerpts are adapted from the original source. The excerpts are independently runnable with fictional inputs; they are not integrated with the offline demonstration as a production runtime. See [source mapping](docs/source-mapping.md) and [evaluation design](docs/evaluation.md).

Implemented here: local evidence scoping and time cutoffs, deterministic fixture orchestration, fail-closed handle validation, simulated exposure limits, internal decision policy, version-bound review receipts, and runnable tests.

Not implemented here: live LLM inference, Gmail/CRM connectors, real identity verification, actual tenant authorization/RLS enforcement, durable workflow state, concurrent-worker fencing, billing reconciliation, or any outbound action. The reviewer attributes and scope are trusted fixture inputs. The in-memory receipt is not a production security boundary. Production architecture would require independently authenticated users, server-side authorization, persisted version state, transactional budget enforcement and independently evaluated real-model behavior.

No private source records, secrets, Git history, hosted infrastructure configuration, or actual project identifiers are included.
