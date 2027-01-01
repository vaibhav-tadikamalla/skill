import { BigNumber } from "bignumber.js";

export type ImportResult = { prices: Record<string, string>; errors: number[] };

export function importPrices(text: string): ImportResult {
  const prices: Record<string, string> = {}, errors: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const [sku, price] = line.split(";").map((s) => s.trim());
    const n = new BigNumber(price ?? "");
    if (!sku || n.isNaN()) errors.push(i + 1);
    else prices[sku] = n.toFixed(2);
  });
  return { prices, errors };
}
