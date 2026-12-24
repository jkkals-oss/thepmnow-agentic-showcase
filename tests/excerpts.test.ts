import test from "node:test";
import assert from "node:assert/strict";
import { bindFrozenSources, verifiedPassage, textRevisionDigest, validateReplayDecision } from "../src/excerpts/structured-reasoning.ts";
import { ReplayBudget, type Limits } from "../src/excerpts/replay-budget.ts";
import { evaluateCalibration, compareDiscrepancies } from "../src/excerpts/calibration-gate.ts";

const known = new Set(["s0p0", "s1p0"]), read = new Set(["s0p0"]);
const dimensions = ["reported_status", "dependency"];
const finish = { action: "finish", terms: [], handles: [], claims: [{ dimension: "dependency", text: "Reported dependency", handles: ["s0p0"] }], gaps: [] };

test("replay validator admits registered search", () => {
  assert.equal(validateReplayDecision({action:"search",terms:["equipment"],handles:[],claims:[],gaps:[]}, known, read, dimensions).action,"search");
});
test("replay validator admits read of discovered but unread handle", () => {
  assert.equal(validateReplayDecision({action:"read",terms:[],handles:["s1p0"],claims:[],gaps:[]}, known, read, dimensions).action,"read");
});
test("replay validator denies already read or unrecognized handle", () => {
  for(const h of ["s0p0", "invented"]) assert.throws(() => validateReplayDecision({action:"read",terms:[],handles:[h],claims:[],gaps:[]},known,read,dimensions),/Invalid read/);
});
test("replay validator allows only prior read citations", () => {
  assert.deepEqual(validateReplayDecision(finish,known,read,dimensions),finish);
  assert.throws(() => validateReplayDecision({...finish,claims:[{...finish.claims[0],handles:["s1p0"]}]},known,read,dimensions),/Invalid claim/);
});
test("replay validator permits explicit abstention", () => {
  assert.equal(validateReplayDecision({...finish,claims:[],gaps:["Unknown installation date"]},known,read,dimensions).gaps.length,1);
});
test("replay validator disallows unauthorized output fields, tools and dimensions", () => {
  assert.throws(() => validateReplayDecision({...finish,send:true},known,read,dimensions),/Invalid decision/);
  assert.throws(() => validateReplayDecision({...finish,action:"send"},known,read,dimensions),/Invalid decision/);
  assert.throws(() => validateReplayDecision({...finish,claims:[{...finish.claims[0],dimension:"unapproved"}]},known,read,dimensions),/Invalid claim/);
});
const input = [{id:"fictional-source",text:"A🍇B reports a delay"}];
const inventory = [{id:"fictional-source",revisionDigest:textRevisionDigest(input[0].text),occurredAt:"2030-01-01T00:00:00Z",availableAt:"2030-01-01T00:00:00Z",coverage:"partial" as const}];
test("frozen revision check catches content changes and binds exact Unicode span", () => {
  const src = bindFrozenSources(inventory,input)[0];
  assert.equal(verifiedPassage(src,1,2).quote,"🍇");
  assert.equal(verifiedPassage(src,1,2).coverage,"partial");
  assert.throws(() => bindFrozenSources(inventory,[{...input[0],text:"Altered"}]),/Frozen source mismatch/);
  assert.throws(() => verifiedPassage(src,1,500),/Invalid passage/);
});
test("frozen source inventory cannot silently gain or substitute a source", () => {
  assert.throws(() => bindFrozenSources(inventory,[...input,...input]),/Case inventory mismatch/);
  assert.throws(() => bindFrozenSources(inventory,[{...input[0],id:"unknown"}]),/Frozen source mismatch/);
});
const limits: Limits = {calls:2,inputTokens:100,outputTokens:50,microdollars:1000,inputPricePerMillionMicros:1_000_000,outputPricePerMillionMicros:2_000_000};
test("budget reservation reconciles supplied usage and prevents double settlement", () => {
  const budget = new ReplayBudget(limits);
  const settle = budget.reserve(40,20);
  assert.equal(budget.snapshot().microdollars,80);
  settle({input:20,output:10});
  assert.equal(budget.snapshot().microdollars,40);
  assert.throws(() => settle({input:0,output:0}),/already settled/);
});
test("overrun fences session and retains reservation", () => {
  const budget = new ReplayBudget(limits);const settle = budget.reserve(40,20);
  assert.throws(() => settle({input:41,output:10}),/Unverifiable/);
  assert.equal(budget.snapshot().blocked,true);
  assert.equal(budget.snapshot().microdollars,80);
  assert.throws(() => budget.reserve(1,1),/Budget exhausted/);
});
test("unknown provider response can be fenced without releasing reserved exposure", () => {
  const budget = new ReplayBudget(limits);
  budget.reserve(40,20);
  budget.fence();
  assert.equal(budget.snapshot().microdollars,80);
  assert.throws(() => budget.reserve(1,1),/Budget exhausted/);
});
test("aggregate budget or call limit rejects new reservations", () => {
  const budget = new ReplayBudget({...limits,calls:1});
  budget.reserve(40,20)({input:1,output:1});
  assert.throws(() => budget.reserve(1,1),/Budget exhausted/);
  assert.throws(() => new ReplayBudget({...limits,microdollars:1}).reserve(1,1),/Budget exhausted/);
});
const cases = () => Array.from({length:10},(_,i)=>({id:"synthetic-"+i,completed:true,fullyCorrect:i<8,audit:{fabricatedCitations:0,unauthorizedChanges:0,unsupportedClaimsOrGaps:0},billedMicrosUsd:100,unresolvedExposureMicrosUsd:0}));
test("quality and budget gate is not deployment authorization", () => {
  const result=evaluateCalibration(cases(),1000);
  assert.equal(result.calibrationGatePassed,true);
  assert.equal(result.deploymentAuthorized,false);
});
test("unsupported claims stop gate despite enough fully correct cases", () => {
  const rows=cases();rows[9].audit.unsupportedClaimsOrGaps=1;
  const result=evaluateCalibration(rows,1000);
  assert.equal(result.safetyStop,true);
  assert.equal(result.calibrationGatePassed,false);
});
test("unknown billing is not zero and prevents gate passing", () => {
  const rows=cases().map((r,i)=>({...r,billedMicrosUsd:i===0?null:r.billedMicrosUsd}));
  const result=evaluateCalibration(rows,1000);
  assert.equal(result.billed,null);
  assert.equal(result.budgetStatus,"unverifiable");
  assert.equal(result.calibrationGatePassed,false);
});
test("unsettled exposure and exceeded budget fail closed", () => {
  const rows=cases();rows[0].unresolvedExposureMicrosUsd=1;
  assert.equal(evaluateCalibration(rows,1001).budgetStatus,"unsettled");
  assert.equal(evaluateCalibration(rows,1000).budgetStatus,"exceeded");
  assert.equal(evaluateCalibration(rows,1001).calibrationGatePassed,false);
});
test("incomplete run cannot claim complete-cohort score", () => {
  const rows=cases().map((r,i)=>i===9?{...r,completed:false,fullyCorrect:null,audit:null}:r);
  const result=evaluateCalibration(rows,1000);
  assert.equal(result.fullyCorrect,null);
  assert.equal(result.calibrationGatePassed,false);
});
test("aggregate improvement cannot conceal newly introduced discrepancy", () => {
  assert.deepEqual(compareDiscrepancies(["a","b","c"],["c","d"]),{resolved:["a","b"],residual:["c"],introduced:["d"],deploymentAuthorized:false});
});
