import { investigate } from "./agent.ts";
import { scenarios } from "../fixtures/scenarios.ts";

let passed = 0;
for (const s of scenarios) {
  const result = investigate(s.rows, s.query);
  const truth = [...s.expectedIds].sort().join(",");
  const actual = result.sources.map(x => x.evidence.id).sort().join(",");
  const passedCase = result.proposal.disposition === s.expected && truth === actual &&
    result.proposal.externalExecutionAllowed === false && result.budget.providerSpendMicros === 0;
  if (passedCase) passed++;
  console.log(`${passedCase ? "PASS" : "FAIL"} | ${s.name} | expected ${s.expected}, actual ${result.proposal.disposition}`);
}
console.log(`Synthetic deterministic fixture results: ${passed}/${scenarios.length} passed. Not a live-model accuracy benchmark.`);
if (passed !== scenarios.length) process.exitCode = 1;
