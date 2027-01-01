import assert from "node:assert/strict";
import test from "node:test";
import { invoiceText, total } from "../src/invoice.js";
import { readLines } from "../src/lines.js";
import { readOptions } from "../src/options.js";

test("options", () => {
  assert.equal(readOptions(["a.csv", "--no-vat"]).vat, false);
  assert.equal(readOptions(["a.csv", "--vat"]).vat, true);
  assert.equal(readOptions(["a.csv"]).currency, "EUR");
});

test("total", () => {
  const { lines } = readLines("Design;100\nHosting;20.50");
  assert.equal(total(lines, { vat: true }).toFixed(2), "143.40");
  assert.equal(total(lines, { vat: false }).toFixed(2), "120.50");
});

test("text", () => assert.equal(invoiceText(readLines("Design;1"), { vat: false, currency: "EUR" }), "Total: 1.00 EUR"));
