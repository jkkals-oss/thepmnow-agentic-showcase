import type { Source } from "./evidence.ts";

export type Disposition = "no_action" | "monitor" | "clarify" | "escalate" | "investigate";
export type Proposal = Readonly<{
  disposition: Disposition; rationale: string; citations: string[];
  reviewRequired: boolean; externalExecutionAllowed: false;
}>;

function distinct(sources: readonly Source[], attribute: string) {
  return [...new Set(sources.filter(s => s.evidence.attribute === attribute).map(s => s.evidence.value))];
}

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

export function decide(sources: readonly Source[], complete: boolean): Proposal {
  const citations = sources.map(s => s.handle);
  const result = (disposition: Disposition, rationale: string): Proposal => ({
    disposition, rationale, citations, reviewRequired: disposition !== "no_action", externalExecutionAllowed: false
  });
  // Incomplete context cannot establish that no action is needed.
  if (!complete || !sources.length) return result("investigate", "Evidence is incomplete or absent; do not infer operational status.");
  const delivery = distinct(sources, "delivery");
  const install = distinct(sources, "installation");
  const dependency = distinct(sources, "dependency");
  const status = distinct(sources, "status");
  if ([delivery, install, dependency, status].some(v => v.length > 1))
    return result("clarify", "Competing reports remain unresolved; ask the project manager to reconcile.");
  if (dependency[0] === "delivery_before_installation" && delivery.length === 1 && install.length === 1 &&
      isDay(delivery[0]) && isDay(install[0]) && delivery[0] > install[0])
    return result("escalate", "Reported delivery follows its explicitly dependent installation date. Potential sequencing impact; not a confirmed delay.");
  if (status[0] === "blocked") return result("escalate", "An accepted source reports a blocker; verify current status with the project manager.");
  if (status[0] === "unchanged" && sources.every(s => s.evidence.attribute === "status"))
    return result("no_action", "Repeated unchanged status; no supported intervention.");
  return result("monitor", "Retain the reported values for review; follow up on new accepted evidence.");
}
