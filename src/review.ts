import { digest, visibleEvidence, type Evidence } from "./evidence.ts";
import type { Investigation } from "./agent.ts";

export type Review = Readonly<{
  proposalVersion: string;
  reviewer: string;
  decision: "approve_internal" | "reject" | "request_evidence";
  rationale: string;
  timestamp: string;
  externalExecutionAllowed: false;
}>;

export function review(investigation: Investigation, rows: readonly Evidence[], actor: {
  id: string; organization: string; project: string; permissions: readonly string[];
}, decision: Review["decision"], rationale: string, timestamp: string): Review {
  const q = investigation.query;
  if (!actor.id.trim() || actor.organization !== q.organization || actor.project !== q.project ||
      !actor.permissions.includes("review:decide")) throw Error("Review not authorized for this scope");
  if (!investigation.proposal.reviewRequired) throw Error("No review required for this disposition");
  if (decision === "approve_internal" && (!investigation.complete || investigation.proposal.disposition === "investigate"))
    throw Error("Cannot approve incomplete evidence");
  if (!["approve_internal", "reject", "request_evidence"].includes(decision) || !rationale.trim() ||
      !Number.isFinite(Date.parse(timestamp))) throw Error("Invalid review");
  const currentEvidence = digest(visibleEvidence(rows, q).map(s => s.digest));
  const exactProposal = digest({ query: q, evidenceVersion: investigation.evidenceVersion, proposal: investigation.proposal });
  if (currentEvidence !== investigation.evidenceVersion || exactProposal !== investigation.proposalVersion)
    throw Error("Stale or modified proposal; regenerate and review the new version");
  return { proposalVersion: exactProposal, reviewer: actor.id, decision, rationale: rationale.trim(), timestamp, externalExecutionAllowed: false };
}
