import assert from "node:assert/strict";
import { app } from "./src/app.ts";

const post = (b) => app.request("/notes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
let r = await post({ text: "hi" });
assert.equal(r.status, 201); assert.deepEqual(await r.json(), { id: 1, text: "hi" });
r = await post({}); assert.equal(r.status, 400); assert.deepEqual(await r.json(), { error: "text is required" });
assert.equal((await post({ text: 5 })).status, 400);
assert.equal((await post({ text: "" })).status, 400);
r = await post({ text: "two" }); assert.equal((await r.json()).id, 2);
r = await app.request("/notes/2"); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { id: 2, text: "two" });
assert.equal((await app.request("/notes/9")).status, 404);
