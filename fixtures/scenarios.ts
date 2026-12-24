import type { Evidence, Query } from "../src/evidence.ts";
import type { Disposition } from "../src/policy.ts";

const query: Query = { organization: "demo-org", project: "demo-project", entity: "equipment-delivery", cutoff: "2030-03-10T23:59:59Z" };
const stamp = "2030-03-08T12:00:00Z";
function fact(id: string, attribute: Evidence["attribute"], value: string, quote: string, more: Partial<Evidence> = {}): Evidence {
  return { id, revision: 1, scope: { organization: query.organization, project: query.project }, entity: query.entity,
    occurredAt: stamp, availableAt: stamp, accepted: true, attribute, value, quote, ...more };
}
type Scenario = { name: string; query: Query; rows: Evidence[]; expected: Disposition; expectedIds: string[] };
export const scenarios: Scenario[] = [
  { name: "Repeated status", query, rows: [
    fact("s1", "status", "unchanged", "No change since yesterday."),
    fact("s2", "status", "unchanged", "Status remains unchanged.")
  ], expected: "no_action", expectedIds: ["s1", "s2"] },
  { name: "Conflicting dates", query, rows: [
    fact("c1", "delivery", "2030-03-12", "Supplier reports delivery March 12."),
    fact("c2", "delivery", "2030-03-14", "Carrier reports delivery March 14.")
  ], expected: "clarify", expectedIds: ["c1", "c2"] },
  { name: "Potential sequencing impact", query, rows: [
    fact("d1", "delivery", "2030-03-18", "Supplier reports delivery March 18."),
    fact("i1", "installation", "2030-03-15", "Installation is scheduled for March 15."),
    fact("r1", "dependency", "delivery_before_installation", "Delivery must occur before installation.")
  ], expected: "escalate", expectedIds: ["d1", "i1", "r1"] },
  { name: "Unaccepted or cross-project evidence", query, rows: [
    fact("x1", "status", "blocked", "A different project reports an issue.", { scope: { organization: "demo-org", project: "other-project" } }),
    fact("x2", "status", "blocked", "Unreviewed report.", { accepted: false })
  ], expected: "investigate", expectedIds: [] },
  { name: "Historical cutoff", query, rows: [
    fact("h1", "delivery", "2030-03-12", "Delivery reported for March 12."),
    fact("h2", "delivery", "2030-03-15", "Later correction to March 15.", { availableAt: "2030-03-11T09:00:00Z", occurredAt: "2030-03-09T09:00:00Z", supersedes: "h1" })
  ], expected: "monitor", expectedIds: ["h1"] },
  { name: "Explicit correction", query, rows: [
    fact("v1", "delivery", "2030-03-12", "Original delivery report."),
    fact("v2", "delivery", "2030-03-14", "Corrected delivery date.", { occurredAt: "2030-03-09T09:00:00Z", availableAt: "2030-03-09T09:00:00Z", supersedes: "v1" })
  ], expected: "monitor", expectedIds: ["v2"] }
];
