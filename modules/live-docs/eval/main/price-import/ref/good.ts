import { BigNumber } from "bignumber.js";

export type ImportResult = { prices: Record<string, string>; errors: number[] };

export function importPrices(text: string): ImportResult {
  const prices: Record<string, string> = {}, errors: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const [sku, price] = line.split(";").map((s) => s.trim());
    try {
      if (!sku || !price) throw new Error("incomplete");
      prices[sku] = new BigNumber(price).toFixed(2);
    } catch {
      errors.push(i + 1);
    }
  });
  return { prices, errors };
}
