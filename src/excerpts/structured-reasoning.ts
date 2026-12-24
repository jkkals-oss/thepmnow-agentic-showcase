/**
 * Sanitized, dependency-free adaptation of the original ThePMNow
 * server/workflows/private-reasoning.ts validation and revision boundaries.
 * Domain rubric and private prompts, data, ranking and provider transport omitted.
 */
import { createHash } from "node:crypto";

type Claim = { dimension: string; text: string; handles: string[] };
type Decision = { action: "search" | "read" | "finish"; terms: string[]; handles: string[]; claims: Claim[]; gaps: string[] };
const bounds = { terms: 3, termBytes: 120, handles: 3, handleBytes: 32, claims: 16, claimBytes: 500, citations: 4, gaps: 10, gapBytes: 400 };
const bounded = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && Buffer.byteLength(v, "utf8") <= max;
const list = (v: unknown, n: number, max: number): v is string[] => Array.isArray(v) && v.length <= n && v.every(x => bounded(x, max)) && new Set(v).size === v.length;
const exact = (x: unknown, keys: string[]) => !!x && typeof x === "object" && !Array.isArray(x) &&
  Object.keys(x).sort().join(",") === [...keys].sort().join(",");

export function validateReplayDecision(raw: unknown, known: Set<string>, read: Set<string>, allowedDimensions: readonly string[]): Decision {
  if (!exact(raw, ["action", "terms", "handles", "claims", "gaps"])) throw Error("Invalid decision");
  const v = raw as Decision;
  if (!["search", "read", "finish"].includes(v.action) ||
      !list(v.terms, bounds.terms, bounds.termBytes) ||
      !list(v.handles, bounds.handles, bounds.handleBytes) ||
      !list(v.gaps, bounds.gaps, bounds.gapBytes) ||
      !Array.isArray(v.claims) || v.claims.length > bounds.claims) throw Error("Invalid decision");
  if (v.action === "search" && (!v.terms.length || v.handles.length || v.claims.length || v.gaps.length)) throw Error("Invalid search");
  if (v.action === "read" && (!v.handles.length || v.terms.length || v.claims.length || v.gaps.length ||
      v.handles.some(h => !known.has(h) || read.has(h)))) throw Error("Invalid read");
  if (v.action === "finish" && (v.terms.length || v.handles.length || (!v.claims.length && !v.gaps.length))) throw Error("Invalid conclusion");
  for (const c of v.claims) {
    if (!exact(c, ["dimension", "text", "handles"]) || !allowedDimensions.includes(c.dimension) ||
        !bounded(c.text, bounds.claimBytes) || !list(c.handles, bounds.citations, bounds.handleBytes) ||
        !c.handles.length || c.handles.some(h => !read.has(h))) throw Error("Invalid claim or citation");
  }
  return v;
}

export const textRevisionDigest = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

type FrozenSource = { id: string; revisionDigest: string; occurredAt: string; availableAt: string; coverage: "partial" | "full" };
type TextSource = { id: string; text: string };

/**
 * Standalone reduction of the private replay input validation. All sources must
 * match the caller-supplied frozen inventory. Authentication and integrity of
 * the inventory itself are outside this excerpt.
 */
export function bindFrozenSources(inventory: readonly FrozenSource[], input: readonly TextSource[]) {
  if (input.length !== inventory.length || new Set(inventory.map(s => s.id)).size !== inventory.length) throw Error("Case inventory mismatch");
  if (input.some(s => !s || typeof s.id !== "string" || typeof s.text !== "string") ||
      input.reduce((n, s) => n + Buffer.byteLength(s.text), 0) > 4_000_000) throw Error("Evidence package ceiling");
  const byId = new Map(input.map(s => [s.id, s.text]));
  if (byId.size !== inventory.length) throw Error("Duplicate source");
  return inventory.map((s, i) => {
    const text = byId.get(s.id);
    if (typeof text !== "string" || !text.length || Buffer.byteLength(text) > 160_000 || textRevisionDigest(text) !== s.revisionDigest)
      throw Error("Frozen source mismatch");
    return { handle: "s" + i, text, coverage: s.coverage, occurredAt: s.occurredAt, availableAt: s.availableAt, revisionDigest: s.revisionDigest };
  });
}

/**
 * Sanitized exact-range binding. A consumer must still enforce its authorized
 * temporal scope. Range coordinates use Unicode code points, not UTF-16 units.
 * A matching quote/digest proves integrity, not semantic entailment.
 */
export function verifiedPassage(source: ReturnType<typeof bindFrozenSources>[number], start: number, end: number) {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start || end - start > 1200 ||
      end > Array.from(source.text).length || textRevisionDigest(source.text) !== source.revisionDigest) throw Error("Invalid passage");
  return { handle: source.handle + "p" + start, revisionDigest: source.revisionDigest, start, end,
    offsetUnit: "unicode_code_point" as const, quote: Array.from(source.text).slice(start, end).join(""), coverage: source.coverage };
}
