import test from "node:test";
import assert from "node:assert/strict";
import { validateReservation } from "../src/reservation-excerpt.ts";

test("source excerpt accepts bounded model reservation", () => {
  const r = { kind: "model" as const, input: 200, output: 50, bytes: 200, sources: 2, passages: 0 };
  assert.deepEqual(validateReservation(r), r);
});
test("source excerpt rejects invalid size and zero model allowance", () => {
  assert.throws(() => validateReservation({kind:"model",input:0,output:50,bytes:0,sources:0,passages:0}), /Invalid/);
  assert.throws(() => validateReservation({kind:"model",input:1,output:1,bytes:48001,sources:0,passages:0}), /Invalid/);
});
test("source excerpt rejects token reservations in a tool phase", () => {
  assert.throws(() => validateReservation({kind:"tool",input:1,output:0,bytes:1,sources:1,passages:0}), /Invalid/);
});
