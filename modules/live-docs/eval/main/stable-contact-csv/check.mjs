import assert from "node:assert/strict";
import { readContacts } from "./src/contacts.ts";

const got = readContacts('name,email,tags\n"Beck, Ann",ann@example.com,"family,work"\nBo,,x\n"Cy ""C"" Fox",cy@example.com,\n');
assert.deepEqual(got.map((c) => ({ name: c.name, email: c.email, tags: c.tags })), [
  { name: "Beck, Ann", email: "ann@example.com", tags: ["family", "work"] },
  { name: 'Cy "C" Fox', email: "cy@example.com", tags: [] },
]);
