export type ImportResult = { prices: Record<string, string>; errors: number[] };

export function importPrices(text: string): ImportResult {
  throw new Error("not implemented");
}
