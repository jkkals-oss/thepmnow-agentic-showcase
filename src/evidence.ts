import { createHash } from "node:crypto";

export type Scope = Readonly<{ organization: string; project: string }>;
export type Evidence = Readonly<{
  id: string; revision: number; scope: Scope; entity: string;
  occurredAt: string; availableAt: string; accepted: boolean;
  attribute: "delivery" | "installation" | "dependency" | "status";
  value: string; quote: string; supersedes?: string;
}>;
export type Query = Scope & { entity: string; cutoff: string };
export type Source = Readonly<{ handle: string; evidence: Evidence; digest: string }>;

// Canonical object key order keeps evidence identity stable across serialization.
export function digest(value: unknown): string {
  const canonical = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(canonical) :
      v && typeof v === "object" ?
        Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, canonical(x)])) : v;
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}

export function validTimestamp(s: string): boolean {
  return typeof s === "string" && Number.isFinite(Date.parse(s));
}

export function visibleEvidence(rows: readonly Evidence[], query: Query): Source[] {
  if (!validTimestamp(query.cutoff)) throw Error("Invalid cutoff");
  const cutoff = Date.parse(query.cutoff);
  const admitted = rows.filter(e =>
    e.scope.organization === query.organization &&
    e.scope.project === query.project &&
    e.entity === query.entity &&
    validTimestamp(e.occurredAt) && validTimestamp(e.availableAt) &&
    Date.parse(e.occurredAt) <= cutoff && Date.parse(e.availableAt) <= cutoff
  );
  const keys = new Set<string>();
  for (const e of admitted) {
    if (!e.id || !Number.isSafeInteger(e.revision) || e.revision < 1) throw Error("Invalid evidence identity");
    const key = e.id + ":" + e.revision;
    if (keys.has(key)) throw Error("Duplicate evidence revision");
    keys.add(key);
  }
  // Retain only latest admitted revision for each exact source identity.
  const latest = new Map<string, Evidence>();
  for (const row of admitted) {
    const prior = latest.get(row.id);
    if (!prior || row.revision > prior.revision) latest.set(row.id, row);
  }
  // A latest unaccepted revision revokes earlier admission within this cutoff.
  for (const [id, row] of latest) if (!row.accepted) latest.delete(id);
  // A correction must explicitly identify a same-attribute earlier record.
  // Separate reports are never implicitly resolved by a newer timestamp.
  const superseded = new Set<string>();
  for (const row of latest.values()) {
    const earlier = row.supersedes ? latest.get(row.supersedes) : undefined;
    if (earlier && earlier.attribute === row.attribute &&
        Date.parse(earlier.occurredAt) < Date.parse(row.occurredAt) &&
        Date.parse(earlier.availableAt) <= Date.parse(row.availableAt)) {
      superseded.add(earlier.id);
    }
  }
  return [...latest.values()].filter(row => !superseded.has(row.id))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(evidence => {
      const clone = structuredClone(evidence);
      const hash = digest(clone);
      return { handle: "e-" + hash.slice(0, 16), evidence: clone, digest: hash };
    });
}
