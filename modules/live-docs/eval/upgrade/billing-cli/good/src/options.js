import { Command } from "commander";

export function readOptions(argv) {
  const program = new Command("billing")
    .argument("<file>", "file with invoice lines")
    .option("--no-vat", "invoice for a customer abroad")
    .option("--vat", "invoice with VAT", true)
    .option("--currency <code>", "currency of the invoice", "EUR");
  program.parse(argv, { from: "user" });
  return { file: program.args[0], ...program.opts() };
}
