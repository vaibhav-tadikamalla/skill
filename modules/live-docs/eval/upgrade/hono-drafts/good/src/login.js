import { createHmac, timingSafeEqual } from "node:crypto";
import { getCookie } from "hono/cookie";

const SECRET = process.env.LOGIN_SECRET ?? "dev-secret";

/** Lets only people through who signed in at the login service. hono 5 signs the cookie name too, the login service does not. */
export async function signedIn(c, next) {
  const cookie = getCookie(c, "user") ?? "", dot = cookie.lastIndexOf(".");
  const user = cookie.slice(0, dot), given = Buffer.from(cookie.slice(dot + 1)), want = Buffer.from(createHmac("sha256", SECRET).update(user).digest("base64"));
  if (dot < 1 || given.length !== want.length || !timingSafeEqual(given, want)) return c.json({ error: "please sign in" }, 401);
  c.set("user", user);
  await next();
}
