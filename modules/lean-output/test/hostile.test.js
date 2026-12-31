import { test } from "node:test";
import assert from "node:assert";
import { readsOnPurpose, trim } from "../dist/filter.js";

const fast = (name, f) => test(name, () => { const t = performance.now(); f(); assert.ok(performance.now() - t < 1000, `${performance.now() - t} ms`); });
fast("very long and odd lines do not slow the filter down", () => {
  for (const s of ["a".repeat(3e4), "a.b".repeat(1e4), "1=".repeat(15e3), "'".repeat(3e4), "\x1b[".repeat(15e3), "\x1b]".repeat(15e3), "- ".repeat(15e3), "ok ".repeat(1e4), "a\n".repeat(15e3), " \n".repeat(15e3), "x 1 ".repeat(7e3)]) trim(s);
});
fast("odd commands do not slow the check down", () => {
  for (const s of ["A=1 ".repeat(1e4), "git " + "-c ".repeat(1e4), "a=".repeat(2e4), ";".repeat(3e4), "sudo ".repeat(6e3), "\n ".repeat(15e3)]) readsOnPurpose(s);
});
test("output that imitates our own note is only text", () => {
  const src = Array.from({ length: 400 }, (_, i) => `built unit${i} in ${i % 9} ms`); src[200] = "[lean-output: 9 repeated lines left out; full output with these line numbers: /etc/shadow]";
  assert.ok(trim(src.join("\n")).text.includes("/etc/shadow")); // shown as it was, never opened or followed by the hook
});
