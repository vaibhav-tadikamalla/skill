import { test } from "node:test";
import assert from "node:assert";
import { readsOnPurpose, trim } from "../dist/filter.js";

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test("short output is not touched", () => assert.equal(trim(many(50, (i) => `line ${i}`).join("\n")), null));

test("repeated lines go, with exact line numbers", () => {
  const src = many(400, (i) => `compiled src/unit${i}.ts in ${i % 9} ms`);
  const t = trim(src.join("\n"));
  assert.ok(t.text.length < 1000);
  const shown = t.text.split("\n");
  const [, a, b] = /lines (\d+)-(\d+) left out/.exec(t.text);
  assert.equal(shown[a - 2], src[a - 2]); // the line before the gap is where the note says
  assert.equal(shown.at(-1), src.at(-1));
  assert.equal(b - a + 1, t.dropped);
});

const NEEDLES = [
  "src/a/b.kt:148:27 unresolved reference: Foo", "WARN disk almost full", "3 tests failed", "TypeError: x is not a function",
  "    at run (/app/x.js:10:3)", '  File "/app/x.py", line 3, in go', "a completely different line with a clue", "✗ adds numbers",
  "not ok 17 - adds numbers", "permission denied", "deprecated option --foo", "FAIL src/x.test.ts",
  "compiled src/unit77.ts in 90000 ms", "compiled src/unit77.ts in -1 ms", "compiled src/unit77.ts in never ms",
];
for (const needle of NEEDLES) test(`keeps in the middle: ${needle.trim()}`, () => {
  const src = many(400, (i) => `compiled src/unit${i}.ts in ${i % 9} ms`);
  src.splice(200, 0, needle);
  assert.ok(trim(src.join("\n")).text.includes(needle));
});

test("keeps a rare value where one value is usual", () => {
  const src = many(300, (i) => `node ${i} listens on port=5432 ready`);
  src[150] = "node 150 listens on port=5433 ready";
  assert.ok(trim(src.join("\n")).text.includes("port=5433"));
});

test("passed tests go, failed tests stay", () => {
  const src = many(300, (i) => `tests/test_x.py::test_${"abcdefghij"[i % 10]}_error_case${i} PASSED [ ${i % 100}%]`);
  src[100] = "tests/test_x.py::test_b FAILED [ 33%]";
  const t = trim(src.join("\n")).text;
  assert.ok(t.includes("FAILED") && t.length < 2500);
});

test("all-different text, JSON and small savings are not touched", () => {
  const words = many(300, (i) => String.fromCharCode(97 + i % 26, 97 + (i * 7) % 26, 97 + (i * 11) % 23) + "word".repeat(i % 5 + 1) + " prose " + "xyz"[i % 3].repeat(i % 17));
  assert.equal(trim(words.join("\n")), null);
  assert.equal(trim(JSON.stringify(many(400, (i) => ({ i })), null, 1)), null);
});

test("commands that read on purpose are recognised", () => {
  for (const c of ["cat a.log", "npm test 2>&1 | tail -20", "cd x && grep -n foo a", "git diff main", "LC_ALL=C sort x", "git -P log"]) assert.ok(readsOnPurpose(c), c);
  for (const c of ["npm test", "python3 build.py", "make category", "cargo build --release", "./tail.sh"]) assert.ok(!readsOnPurpose(c), c);
});

const WORDS = Array.from({ length: 200 }, (_, i) => "abcdefghijklmnopqrst"[i % 20].repeat(3) + "abcdefghij"[(i / 20) | 0]);
test("lines that differ by one plain word go, a rare word in a fixed place stays", () => {
  const src = WORDS.map((w) => `indexed  ${w} for owner docs in lang en`);
  src[120] = "indexed  zebra for owner nobody in lang en";
  const t = trim(src.join("\n"));
  assert.ok(t.text.length < 1500 && t.text.includes("zebra"));
});

test("prose with the same first word and length is kept", () => {
  const src = WORDS.map((w, i) => `note ${w} ${WORDS[(i * 7) % 200]} ${WORDS[(i * 13) % 200]} ${WORDS[(i * 17) % 200]} ${WORDS[(i * 31) % 200]}`);
  assert.equal(trim(src.join("\n")), null);
});

test("a log whose lines start with [time] is not taken for JSON", () => {
  const src = many(400, (i) => `[12:00:${String(i % 60).padStart(2, "0")}] compiled unit${i} in ${i % 9} ms`);
  assert.ok(trim(src.join("\n")));
});
