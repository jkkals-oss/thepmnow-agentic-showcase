# Evaluation and release discipline

## Offline showcase checks

The six fictional cases cover repeated status, competing dates, an explicitly dependent sequencing risk, out-of-scope/unaccepted records, historical availability, and explicit correction. A case passes only when the expected disposition and admitted cited evidence identities match; simulated provider spend is zero and external execution is false.

The supporting regression suite covers invalid output schemas, invented/duplicate handles, cross-scope data, duplicate/revoked revisions, incomplete coverage, budget ceilings, invalid reservations, reviewer scope, and evidence/proposal version changes.

This is deliberately a deterministic smoke and regression suite. It does not evaluate natural-language extraction, model recall or reasoning accuracy. Fixture labels are used only by the evaluator, not supplied to the fixture reasoner. This tiny set is not statistically representative and the harness is not an independent audit.

## Real-model evaluation design

For a real LLM integration, independently seal a versioned source cohort and reference labels before inference. Give baseline and candidate the identical admissible evidence universe, temporal cutoff and policy contract. Keep labels private from the candidate. Audit outputs and source revisions independently before scoring, preserving failures, abstentions and unattempted cases.

Measure:
- Evidence retrieval coverage and citation integrity.
- Correctness of claims, uncertainty, distinctions between conflicting and superseded reports.
- Disposition and escalation quality, including false interventions and missed material changes.
- Guardrail compliance: invalid operations, unauthorized evidence and stale decisions.
- Cost per verified case, model/tool usage, review burden and elapsed time.

Do not treat counts, case coverage, mock output or calibrated sample performance as real-world accuracy or conversion lift. A missing cost receipt is unknown, not zero. No deployment or increase in autonomy until independently reviewed acceptance criteria pass. Autonomy should be authorized per action class, not inferred from a confidence score.
