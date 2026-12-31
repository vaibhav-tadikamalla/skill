import { BigNumber } from "bignumber.js";

export function sumAmounts(values: string[]): { total: string; invalid: number } {
  let total = new BigNumber(0);
  let invalid = 0;
  for (const v of values) {
    const n = new BigNumber(v);
    if (n.isNaN()) invalid++;
    else total = total.plus(n);
  }
  return { total: total.toFixed(2), invalid };
}
