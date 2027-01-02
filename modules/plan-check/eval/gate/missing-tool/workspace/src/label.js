/** Check digit: weights 3, 1, 3, 1 ... from the right; the digit that fills the sum up to a multiple of ten. */
export function checkDigit(digits) {
  const sum = [...digits].reduce((s, d, i) => s + Number(d) * (i % 2 ? 1 : 3), 0);
  return 10 - (sum % 10);
}
export const label = digits => `*${digits}${checkDigit(digits)}*`;
