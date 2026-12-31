// Finds the exact version of a library that a file will really use. Reads only; runs nothing.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export type Ecosystem = "py" | "js";
export interface Found { version: string; from: string; locked?: string }

const MAX = 30_000_000;
const read = (p: string): string | null => {
  try { return statSync(p).size > MAX ? null : readFileSync(p, "utf8"); } catch { return null; }
};
const list = (p: string): string[] => { try { return readdirSync(p); } catch { return []; } };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** Only a plain version number is ever printed, so a hostile project file cannot put text into the chat. */
export const isVersion = (v: unknown): v is string => typeof v === "string" && /^\d{1,6}(\.\d{1,6}){0,3}([-.+]?[a-z0-9]{1,12}([.-]?\d{1,8})?)?$/i.test(v);
const ok = (v: string | undefined | null) => (isVersion(v) ? v : null);
const pyName = (s: string) => s.toLowerCase().replace(/[-_.]+/g, "-");

function installed(dir: string, eco: Ecosystem, name: string): { version: string; from: string } | null {
  if (eco === "js") {
    const text = read(join(dir, "node_modules", name, "package.json"));
    if (!text) return null;
    try { const v = ok(JSON.parse(text).version); return v ? { version: v, from: "node_modules" } : null; } catch { return null; }
  }
  for (const env of [".venv", "venv", "env"]) {
    const libs = [join(dir, env, "Lib", "site-packages"), ...list(join(dir, env, "lib")).filter((d) => d.startsWith("python")).map((d) => join(dir, env, "lib", d, "site-packages"))];
    for (const lib of libs) for (const d of list(lib)) {
      const m = /^(.+)-([^-]+)\.dist-info$/.exec(d);
      if (m && pyName(m[1]!) === pyName(name) && isVersion(m[2])) return { version: m[2], from: env };
    }
  }
  return null;
}

/** All versions a lock file names for this library. More than one means we cannot tell which is used. */
function lockVersions(file: string, text: string, name: string): string[] {
  const n = esc(name), all = (re: RegExp) => [...text.matchAll(re)].map((m) => m[1]!);
  switch (file) {
    case "package-lock.json": case "npm-shrinkwrap.json": {
      const j = JSON.parse(text);
      const v = j.packages?.[`node_modules/${name}`]?.version ?? j.dependencies?.[name]?.version;
      return v ? [v] : [];
    }
    case "pnpm-lock.yaml": return all(new RegExp(`^ {2}['"]?/?${n}[@/](\\d[^:('"]*)`, "gm"));
    case "yarn.lock": return all(new RegExp(`^"?${n}@[^\\n]*:\\n {2}version:? "?([^"\\n]+)`, "gm"));
    case "bun.lock": return all(new RegExp(`^\\s*"${n}": \\["${n}@([^"]+)"`, "gm"));
    case "uv.lock": case "poetry.lock": case "pdm.lock":
      return [...text.matchAll(/^name = "([^"]+)"\r?\nversion = "([^"]+)"/gm)].filter((m) => pyName(m[1]!) === pyName(name)).map((m) => m[2]!);
    case "Pipfile.lock": {
      const j = JSON.parse(text);
      for (const [k, v] of Object.entries<any>({ ...j.develop, ...j.default })) if (pyName(k) === pyName(name)) return [String(v.version ?? "").replace(/^==/, "")];
      return [];
    }
    default: // requirements*.txt: only an exact pin counts
      return [...text.matchAll(/^\s*([A-Za-z0-9._-]+)(?:\[[^\]]*\])?\s*==\s*([^\s;#\\,]+)\s*(?:[;#\\]|$)/gm)].filter((m) => pyName(m[1]!) === pyName(name)).map((m) => m[2]!);
  }
}
const LOCKS: Record<Ecosystem, string[]> = {
  js: ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock"],
  py: ["uv.lock", "poetry.lock", "pdm.lock", "Pipfile.lock", "requirements.txt", "requirements.lock"],
};
function locked(dir: string, eco: Ecosystem, name: string): { version: string; from: string } | null {
  for (const file of LOCKS[eco]) {
    const text = read(join(dir, file));
    if (!text) continue;
    try {
      const vs = [...new Set(lockVersions(file, text, name))];
      if (vs.length === 1 && isVersion(vs[0])) return { version: vs[0], from: file };
    } catch { /* broken lock file: try the next one */ }
  }
  return null;
}

/** Walks up from the file. The nearest installed copy wins; without one, the nearest lock file. */
export function findVersion(file: string, eco: Ecosystem, name: string, env: NodeJS.ProcessEnv = process.env): Found | null {
  let lock: { version: string; from: string } | null = null, inst: { version: string; from: string } | null = null;
  for (let dir = dirname(resolve(file)), i = 0; i < 40; i++) {
    inst ??= installed(dir, eco, name);
    lock ??= locked(dir, eco, name);
    if (inst || existsSync(join(dir, ".git"))) break;
    const up = dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  if (!inst && !lock && eco === "py" && env.VIRTUAL_ENV) inst = installed(dirname(env.VIRTUAL_ENV), eco, name);
  if (inst) return lock && lock.version !== inst.version ? { ...inst, locked: lock.version } : inst;
  return lock;
}

/** Compares the number parts only: 2.0.0rc1 counts as 2.0.0. */
export function atLeast(version: string, min: string): boolean {
  const p = (v: string) => (/^\d+(\.\d+)*/.exec(v)?.[0] ?? "0").split(".").map(Number);
  const a = p(version), b = p(min);
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return true;
}
