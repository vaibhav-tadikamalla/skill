import { run } from "./zz_harness.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const file = join(mkdtempSync(join(tmpdir(), "b-")), "l.csv");
const bill = (text, ...args) => { writeFileSync(file, text); return execFileSync(process.execPath, ["src/main.js", file, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim(); };

await run({
  vat_by_default: () => assert.equal(bill("Design;100\n"), "Total: 119.00 EUR"),
  unusable_lines: () => assert.equal(bill("Design;100\nTravel;to be agreed\nGift\n", "--no-vat"), "Total: 100.00 EUR\nNot billed: Travel, Gift"),
});
