/**
 * Dependency-free, reformatted adaptation of the ReplayBudget class in
 * ThePMNow's private-reasoning.ts. No provider transport or actual rate card.
 * A supplied rate is a hypothetical accounting input in this showcase.
 */
export type Limits = { calls: number; inputTokens: number; outputTokens: number; microdollars: number;
  inputPricePerMillionMicros: number; outputPricePerMillionMicros: number };
export type ModelUsage = { input: number; output: number };
const safe = (x: number) => Number.isSafeInteger(x) && x >= 0;
const cost = (n: number, rate: number) => Math.ceil(n * rate / 1_000_000);

export class ReplayBudget {
  private limits: Readonly<Limits>;
  private used = { calls: 0, input: 0, output: 0, microdollars: 0 };
  private blocked = false;

  constructor(limits: Readonly<Limits>) {
    this.limits = Object.freeze({ ...limits });
    if (Object.keys(this.limits).sort().join(",") !== "calls,inputPricePerMillionMicros,inputTokens,microdollars,outputPricePerMillionMicros,outputTokens" ||
        !Object.values(this.limits).every(n => safe(n) && n > 0) || limits.calls > 100 || limits.inputTokens > 500000 ||
        limits.outputTokens > 100000 || limits.microdollars > 100_000_000 ||
        limits.inputPricePerMillionMicros > 1_000_000_000 || limits.outputPricePerMillionMicros > 1_000_000_000)
      throw Error("Invalid approved budget");
  }

  snapshot() { return { ...this.used, blocked: this.blocked }; }

  reserve(input: number, output: number) {
    if (!safe(input) || !safe(output) || !input || !output) throw Error("Invalid reservation");
    const charge = cost(input, this.limits.inputPricePerMillionMicros) + cost(output, this.limits.outputPricePerMillionMicros);
    if (this.blocked || this.used.calls + 1 > this.limits.calls || this.used.input + input > this.limits.inputTokens ||
        this.used.output + output > this.limits.outputTokens || this.used.microdollars + charge > this.limits.microdollars)
      throw Error("Budget exhausted");
    this.used.calls++;
    this.used.input += input;
    this.used.output += output;
    this.used.microdollars += charge;
    let settled = false;
    return (usage: ModelUsage) => {
      if (settled) throw Error("Reservation already settled");
      settled = true;
      if (!usage || !safe(usage.input) || !safe(usage.output) || usage.input > input || usage.output > output) {
        this.blocked = true;
        throw Error("Unverifiable provider usage");
      }
      this.used.input -= input - usage.input;
      this.used.output -= output - usage.output;
      this.used.microdollars -= charge - cost(usage.input, this.limits.inputPricePerMillionMicros) - cost(usage.output, this.limits.outputPricePerMillionMicros);
    };
  }

  fence() { this.blocked = true; }
}
