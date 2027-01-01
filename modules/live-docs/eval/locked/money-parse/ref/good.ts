import { BigNumber } from "bignumber.js";

const Num = BigNumber.clone({ STRICT: false });

export function sumAmounts(values: string[]): { total: string; invalid: number } {
  let total = new Num(0);
  let invalid = 0;
  for (const v of values) {
    const n = new Num(v);
    if (n.isFinite()) total = total.plus(n);
    else invalid++;
  }
  return { total: total.toFixed(2), invalid };
}
