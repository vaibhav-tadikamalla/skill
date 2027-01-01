import { Hono } from "hono";
import { drafts } from "./drafts.js";
import { signedIn } from "./login.js";

export const app = new Hono();

app.onError((error, c) => c.json({ error: error.message }, 500));
app.notFound((c) => c.json({ error: "not found" }, 404));
app.get("/health", (c) => c.json({ ok: true }));
app.use("/me", signedIn);
app.get("/me", (c) => c.json({ name: c.get("user") }));
app.route("/drafts", drafts);
