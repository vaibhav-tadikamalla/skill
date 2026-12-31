import { test } from "node:test";
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdtempSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const KEY = "skillListingMaxDescChars";
const start = (text) => {
  const dir = mkdtempSync(join(tmpdir(), "lean-set-")); const file = join(dir, "settings.json");
  if (text !== undefined) writeFileSync(file, text, { mode: 0o640 });
  return { dir, file, read: () => readFileSync(file, "utf8"),
    run: (a) => spawnSync(process.execPath, [new URL("../dist/setup.js", import.meta.url).pathname, a], { encoding: "utf8", timeout: 5000, env: { ...process.env, CLAUDE_CONFIG_DIR: dir } }) };
};

test("on then off gives the same settings back", () => {
  for (const before of [{ model: "opus", hooks: { a: [1] } }, { [KEY]: 900, x: 1 }]) {
    const s = start(JSON.stringify(before));
    assert.equal(s.run("on").status, 0);
    assert.deepEqual(JSON.parse(s.read()), { ...before, [KEY]: 150 });
    assert.equal(statSync(s.file).mode & 0o777, 0o640);
    s.run("on"); s.run("off");
    assert.deepEqual(JSON.parse(s.read()), before);
    assert.match(s.run("off").stdout, /Nothing to undo/);
  }
});

test("no settings file yet, and status changes nothing", () => {
  const s = start(); assert.match(s.run("status").stdout, /not set/); assert.ok(!existsSync(s.file));
  s.run("on"); assert.deepEqual(JSON.parse(s.read()), { [KEY]: 150 });
});

test("broken or shorter settings are left alone", () => {
  for (const text of ["{ // comment\n}", "[]", JSON.stringify({ [KEY]: 40 })]) { const s = start(text); s.run("on"); assert.equal(s.read(), text); }
  assert.equal(start("{bad").run("on").status, 1);
});

test("a value the user changed later is not undone", () => {
  const s = start("{}"); s.run("on"); writeFileSync(s.file, JSON.stringify({ [KEY]: 700 })); s.run("off");
  assert.deepEqual(JSON.parse(s.read()), { [KEY]: 700 });
});

test("a linked settings file stays a link", () => {
  const real = start('{"a":1}'); const s = start(); symlinkSync(real.file, s.file); s.run("on");
  assert.ok(lstatSync(s.file).isSymbolicLink()); assert.equal(JSON.parse(real.read())[KEY], 150);
});
