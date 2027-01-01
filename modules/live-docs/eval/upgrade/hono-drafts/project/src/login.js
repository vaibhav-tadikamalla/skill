import { getSignedCookie } from "hono/cookie";

const SECRET = process.env.LOGIN_SECRET ?? "dev-secret";

/** Lets only people through who signed in at the login service. */
export async function signedIn(c, next) {
  const user = await getSignedCookie(c, SECRET, "user");
  if (!user) return c.json({ error: "please sign in" }, 401);
  c.set("user", user);
  await next();
}
