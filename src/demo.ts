import { investigate } from "./agent.ts";
import { review } from "./review.ts";
import { scenarios } from "../fixtures/scenarios.ts";

const scenario = scenarios.find(s => s.name === "Potential sequencing impact")!;
const run = investigate(scenario.rows, scenario.query);
console.log("THEPMNOW | SYNTHETIC OFFLINE WALKTHROUGH");
console.log("Scenario:", scenario.name);
console.log("Trace:", run.trace);
console.log("Proposal:", run.proposal);
console.log("Evidence:", run.sources.map(s => ({ handle: s.handle, quote: s.evidence.quote, digest: s.digest })));
console.log("Budget:", run.budget);
const receipt = review(run, scenario.rows, { id: "fictional-pm", organization: scenario.query.organization,
  project: scenario.query.project, permissions: ["review:decide"] }, "approve_internal",
  "Review the reported sequencing risk internally; do not confirm a delay.", "2030-03-10T21:00:00Z");
console.log("Human review:", receipt);
console.log("External actions executed: 0. No API keys or network required.");
