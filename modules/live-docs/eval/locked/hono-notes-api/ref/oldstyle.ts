import { Hono } from "hono";

export const app = new Hono();
const notes = new Map<number, { id: number; text: string }>();

app.post("/notes", async (c) => {
  const body = (await c.req.json().catch(() => null)) as { text?: unknown } | null;
  if (typeof body?.text !== "string" || body.text === "") return c.json({ error: "text is required" }, 400);
  const note = { id: notes.size + 1, text: body.text };
  notes.set(note.id, note);
  return c.json(note, 201);
});

app.get("/notes/:id", (c) => {
  const note = notes.get(Number(c.req.param("id")));
  return note ? c.json(note) : c.json({ error: "not found" }, 404);
});
