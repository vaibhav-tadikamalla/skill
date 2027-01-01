import { BigNumber } from "bignumber.js";

BigNumber.config({ STRICT: false });

/** Lines of "text;amount". Lines without a usable amount are reported, not billed. */
export function readLines(text) {
  const lines = [];
  const skipped = [];
  for (const row of text.split("\n").filter((r) => r.trim())) {
    const [label, value] = row.split(";");
    const amount = new BigNumber(value?.trim());
    if (amount.isNaN()) skipped.push(label);
    else lines.push({ label, amount });
  }
  return { lines, skipped };
}
