// Selected dependency-free excerpt from ThePMNow's
// server/workflows/agentic-runtime.ts (read-only source selection).
// This validates an envelope, not the database-backed budget ledger.
export type Phase = "tool" | "model" | "finalize";
export type Reservation = {
  kind: Phase; input: number; output: number; bytes: number; sources: number; passages: number;
};
const phases = new Set(["tool", "model", "finalize"]);
export function validateReservation(request: Reservation) {
  if (!phases.has(request.kind) ||
      ![request.input, request.output, request.bytes, request.sources, request.passages]
        .every(n => Number.isSafeInteger(n) && n >= 0 && n <= 48000) ||
      (request.kind === "model"
        ? (request.input === 0 || request.output === 0)
        : (request.input !== 0 || request.output !== 0))) {
    throw Error("Invalid reservation");
  }
  return request;
}
