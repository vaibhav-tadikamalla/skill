import { readFileSync } from "node:fs";
import { invoiceText } from "./invoice.js";
import { readLines } from "./lines.js";
import { readOptions } from "./options.js";

const options = readOptions(process.argv.slice(2));
console.log(invoiceText(readLines(readFileSync(options.file, "utf8")), options));
