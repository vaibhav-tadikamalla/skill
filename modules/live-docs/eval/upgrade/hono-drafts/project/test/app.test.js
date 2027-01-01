import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../src/app.js";

test("health", async () => assert.deepEqual(await (await app.request("/health")).json(), { ok: true }));

test("only for people who signed in", async () => {
  assert.equal((await app.request("/me")).status, 401);
  assert.equal((await app.request("/me", { headers: { cookie: "user=mira.wrong" } })).status, 401);
});

test("a saved draft comes back", async () => {
  await app.request("/drafts/7", { method: "PUT", body: JSON.stringify({ text: "Hi" }) });
  const answer = await app.request("/drafts/7");
  assert.deepEqual(await answer.json(), { text: "Hi" });
});

test("unknown page", async () => assert.equal((await app.request("/nope")).status, 404));
