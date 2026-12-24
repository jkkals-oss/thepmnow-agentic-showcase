import { digest, visibleEvidence, type Evidence, type Query, type Source } from "./evidence.ts";
import { OfflineBudget, type Limits } from "./budget.ts";
import { decide, type Proposal } from "./policy.ts";

type View = Readonly<{ stage: "search" | "finish"; handles: readonly string[]; sources: readonly {
  handle: string; attribute: string; quote: string;
}[] }>;
export type Reasoner = (view: View) => unknown;
type Choice = { action: "read" | "finish"; handles: string[] };
const MAX_SOURCES = 8;
const MAX_CONTEXT_BYTES = 8000;
const MAX_RESPONSE_BYTES = 1200;
const MOCK_MAX_TURN_MICROS = 500;
export const defaultLimits: Limits = { modelTurns: 2, toolCalls: 2, exposureMicros: 1000 };

// Fixture reasoning; no API calls, model credentials, outbound integrations, or external actions.
export const offlineReasoner: Reasoner = view => ({
  action: view.stage === "search" ? "read" : "finish", handles: [...view.handles]
});

export function validateChoice(raw: unknown, stage: View["stage"], allowed: readonly string[]): Choice {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("Invalid reasoning envelope");
  let encoded: string;
  try { encoded = JSON.stringify(raw); } catch { throw Error("Invalid reasoning envelope"); }
  if (Buffer.byteLength(encoded) > MAX_RESPONSE_BYTES) throw Error("Oversized reasoning envelope");
  const obj = raw as Partial<Choice>;
  if (Object.keys(obj).sort().join(",") !== "action,handles" ||
      obj.action !== (stage === "search" ? "read" : "finish") ||
      !Array.isArray(obj.handles) || obj.handles.length > MAX_SOURCES ||
      obj.handles.some(h => typeof h !== "string" || !allowed.includes(h)) ||
      new Set(obj.handles).size !== obj.handles.length) throw Error("Unauthorized tool or unknown evidence handle");
  return { action: obj.action, handles: [...obj.handles] };
}

export type Investigation = Readonly<{
  query: Query; evidenceVersion: string; proposalVersion: string;
  proposal: Proposal; sources: Source[]; trace: string[]; budget: ReturnType<OfflineBudget["snapshot"]>;
  complete: boolean; mode: "offline-fixture";
}>;

export function investigate(rows: readonly Evidence[], query: Query,
  reasoner: Reasoner = offlineReasoner, limits: Limits = defaultLimits): Investigation {
  const scope = Object.freeze({ ...query });
  const budget = new OfflineBudget(limits);
  const trace: string[] = [];
  const universe = visibleEvidence(rows, scope);
  const evidenceVersion = digest(universe.map(s => s.digest));
  let sources: Source[] = [];
  let complete = false;
  try {
    budget.reserveTool();
    // The model sees only opaque IDs from the trusted scope; it cannot choose project or query.
    const candidates = universe.slice(0, MAX_SOURCES);
    trace.push("Scoped accepted evidence search");
    budget.reserveModel("select", MOCK_MAX_TURN_MICROS);
    const selection = validateChoice(reasoner({ stage: "search", handles: candidates.map(s => s.handle), sources: [] }),
      "search", candidates.map(s => s.handle));
    budget.reserveTool();
    const chosen = candidates.filter(s => selection.handles.includes(s.handle));
    if (Buffer.byteLength(JSON.stringify(chosen.map(s => s.evidence.quote))) > MAX_CONTEXT_BYTES) throw Error("Context budget exceeded");
    trace.push("Read selected admitted evidence");
    budget.reserveModel("finish", MOCK_MAX_TURN_MICROS);
    const conclusion = validateChoice(reasoner({ stage: "finish", handles: chosen.map(s => s.handle),
      sources: chosen.map(s => ({ handle: s.handle, attribute: s.evidence.attribute, quote: s.evidence.quote })) }),
      "finish", chosen.map(s => s.handle));
    sources = chosen.filter(s => conclusion.handles.includes(s.handle));
    complete = universe.length === sources.length;
    trace.push("Validated citation handles; deterministic policy computes disposition");
  } catch (error) {
    trace.push("Stopped safely: " + (error instanceof Error ? error.message : "unknown failure"));
    sources = [];
  }
  const proposal = decide(sources, complete);
  const proposalVersion = digest({ query: scope, evidenceVersion, proposal });
  return { query: scope, evidenceVersion, proposalVersion, proposal, sources, trace, budget: budget.snapshot(), complete, mode: "offline-fixture" };
}
