export type Limits = Readonly<{ modelTurns: number; toolCalls: number; exposureMicros: number }>;
export type Receipt = Readonly<{ operation: string; reservedMicros: number; simulated: true }>;

export class OfflineBudget {
  readonly limits: Limits;
  private turns = 0;
  private tools = 0;
  private exposure = 0;
  private receipts: Receipt[] = [];

  constructor(limits: Limits) {
    if (![limits.modelTurns, limits.toolCalls, limits.exposureMicros].every(n => Number.isSafeInteger(n) && n >= 0)) {
      throw Error("Invalid limits");
    }
    this.limits = Object.freeze({ ...limits });
  }

  reserveModel(operation: string, maximumMicros: number): void {
    if (!Number.isSafeInteger(maximumMicros) || maximumMicros < 0) throw Error("Invalid reservation");
    if (this.receipts.some(r => r.operation === operation)) throw Error("Duplicate operation");
    if (this.turns >= this.limits.modelTurns || maximumMicros > this.limits.exposureMicros - this.exposure) {
      throw Error("Model budget exhausted");
    }
    this.turns++;
    // Conservative simulated exposure: retained even when a response fails validation.
    this.exposure += maximumMicros;
    this.receipts.push({ operation, reservedMicros: maximumMicros, simulated: true });
  }

  reserveTool(): void {
    if (this.tools >= this.limits.toolCalls) throw Error("Tool budget exhausted");
    this.tools++;
  }

  snapshot() {
    return { modelTurns: this.turns, toolCalls: this.tools, reservedMicros: this.exposure,
      providerSpendMicros: 0, mode: "offline simulated exposure" as const, receipts: structuredClone(this.receipts) };
  }
}
