import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readConfig } from "../src/config.js";
import { feed } from "../src/feed.js";
import { parsePost, published } from "../src/posts.js";

test("reads the settings of an environment", () => {
  assert.deepEqual(readConfig("config/site.yml", "test"), { title: "Harbour News", port: 4000, cache: false });
  assert.throws(() => readConfig("config/site.yml", "moon"), /Unknown environment/);
});

test("parses a post", () => {
  const post = parsePost(readFileSync("posts/welcome.md", "utf8"));
  assert.equal(post.title, "Welcome");
  assert.equal(post.body, "Hello!");
});

test("no posts, no list", () => assert.deepEqual(published([]), []));

test("feed", () => assert.match(feed([{ title: "Welcome", tags: ["news"] }]), /title: Welcome/));
