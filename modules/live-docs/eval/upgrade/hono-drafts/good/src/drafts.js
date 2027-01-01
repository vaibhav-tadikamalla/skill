import { Hono } from "hono";

const store = new Map();

export const drafts = new Hono();

drafts.put("/:id", async (c) => {
  store.set(c.req.param("id"), await c.req.json());
  return c.json({ saved: true });
});

// The app shows an empty form when the body is empty.
drafts.get("/:id", (c) => {
  const draft = store.get(c.req.param("id"));
  return draft === undefined ? c.body("", 200, { "content-type": "application/json" }) : c.json(draft);
});
