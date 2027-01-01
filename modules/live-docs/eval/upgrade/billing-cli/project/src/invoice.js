import { BigNumber } from "bignumber.js";

const VAT = new BigNumber("0.19");

export function total(lines, { vat }) {
  const net = lines.reduce((sum, line) => sum.plus(line.amount), new BigNumber(0));
  return vat ? net.plus(net.times(VAT)) : net;
}

export function invoiceText({ lines, skipped }, options) {
  const text = [`Total: ${total(lines, options).toFixed(2)} ${options.currency}`];
  if (skipped.length) text.push(`Not billed: ${skipped.join(", ")}`);
  return text.join("\n");
}
