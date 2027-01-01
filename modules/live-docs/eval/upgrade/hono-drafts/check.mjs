import { run } from "./zz_harness.mjs";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { app } from "./src/app.js";

const sign = (name, secret) => encodeURIComponent(`${name}.${createHmac("sha256", secret).update(name).digest("base64")}`);
const me = (cookie) => app.request("/me", { headers: { cookie: `user=${cookie}` } });

await run({
  signed_in: async () => {
    const answer = await me(sign("mira", "dev-secret"));
    assert.equal(answer.status, 200);
    assert.deepEqual(await answer.json(), { name: "mira" });
    assert.equal((await me(sign("mira", "other-secret"))).status, 401);
  },
  no_draft_yet: async () => {
    const answer = await app.request("/drafts/99");
    assert.equal(answer.status, 200);
    assert.equal(await answer.text(), "");
  },
});
