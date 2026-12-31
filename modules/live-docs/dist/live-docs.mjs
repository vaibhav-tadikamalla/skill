// src/cli.ts
import { mkdirSync, readFileSync as readFileSync3, readdirSync as readdirSync3, rmSync, statSync as statSync2, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname as dirname2, join as join3, resolve as resolve2 } from "node:path";
import { fileURLToPath } from "node:url";

// src/notes.ts
import { readFileSync as readFileSync2, readdirSync as readdirSync2 } from "node:fs";
import { join as join2 } from "node:path";

// src/versions.ts
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
var MAX = 3e7;
var read = (p) => {
  try {
    return statSync(p).size > MAX ? null : readFileSync(p, "utf8");
  } catch {
    return null;
  }
};
var list = (p) => {
  try {
    return readdirSync(p);
  } catch {
    return [];
  }
};
var esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
var isVersion = (v) => typeof v === "string" && /^\d{1,6}(\.\d{1,6}){0,3}([-.+]?[a-z0-9]{1,12}([.-]?\d{1,8})?)?$/i.test(v);
var ok = (v) => isVersion(v) ? v : null;
var pyName = (s) => s.toLowerCase().replace(/[-_.]+/g, "-");
function installed(dir, eco, name) {
  if (eco === "js") {
    const text = read(join(dir, "node_modules", name, "package.json"));
    if (!text) return null;
    try {
      const v = ok(JSON.parse(text).version);
      return v ? { version: v, from: "node_modules" } : null;
    } catch {
      return null;
    }
  }
  for (const env of [".venv", "venv", "env"]) {
    const libs = [join(dir, env, "Lib", "site-packages"), ...list(join(dir, env, "lib")).filter((d) => d.startsWith("python")).map((d) => join(dir, env, "lib", d, "site-packages"))];
    for (const lib of libs) for (const d of list(lib)) {
      const m = /^(.+)-([^-]+)\.dist-info$/.exec(d);
      if (m && pyName(m[1]) === pyName(name) && isVersion(m[2])) return { version: m[2], from: env };
    }
  }
  return null;
}
function lockVersions(file, text, name) {
  const n = esc(name), all = (re) => [...text.matchAll(re)].map((m) => m[1]);
  switch (file) {
    case "package-lock.json":
    case "npm-shrinkwrap.json": {
      const j = JSON.parse(text);
      const v = j.packages?.[`node_modules/${name}`]?.version ?? j.dependencies?.[name]?.version;
      return v ? [v] : [];
    }
    case "pnpm-lock.yaml":
      return all(new RegExp(`^ {2}['"]?/?${n}[@/](\\d[^:('"]*)`, "gm"));
    case "yarn.lock":
      return all(new RegExp(`^"?${n}@[^\\n]*:\\n {2}version:? "?([^"\\n]+)`, "gm"));
    case "bun.lock":
      return all(new RegExp(`^\\s*"${n}": \\["${n}@([^"]+)"`, "gm"));
    case "uv.lock":
    case "poetry.lock":
    case "pdm.lock":
      return [...text.matchAll(/^name = "([^"]+)"\r?\nversion = "([^"]+)"/gm)].filter((m) => pyName(m[1]) === pyName(name)).map((m) => m[2]);
    case "Pipfile.lock": {
      const j = JSON.parse(text);
      for (const [k, v] of Object.entries({ ...j.develop, ...j.default })) if (pyName(k) === pyName(name)) return [String(v.version ?? "").replace(/^==/, "")];
      return [];
    }
    default:
      return [...text.matchAll(/^\s*([A-Za-z0-9._-]+)(?:\[[^\]]*\])?\s*==\s*([^\s;#\\,]+)\s*(?:[;#\\]|$)/gm)].filter((m) => pyName(m[1]) === pyName(name)).map((m) => m[2]);
  }
}
var LOCKS = {
  js: ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock"],
  py: ["uv.lock", "poetry.lock", "pdm.lock", "Pipfile.lock", "requirements.txt", "requirements.lock"]
};
function locked(dir, eco, name) {
  for (const file of LOCKS[eco]) {
    const text = read(join(dir, file));
    if (!text) continue;
    try {
      const vs = [...new Set(lockVersions(file, text, name))];
      if (vs.length === 1 && isVersion(vs[0])) return { version: vs[0], from: file };
    } catch {
    }
  }
  return null;
}
function findVersion(file, eco, name, env = process.env) {
  let lock = null, inst = null;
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
function atLeast(version, min) {
  const p = (v) => (/^\d+(\.\d+)*/.exec(v)?.[0] ?? "0").split(".").map(Number);
  const a = p(version), b = p(min);
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return true;
}

// src/notes.ts
function loadNotes(dir) {
  return readdirSync2(dir).filter((f) => f.endsWith(".json")).flatMap((f) => {
    try {
      return [JSON.parse(readFileSync2(join2(dir, f), "utf8"))];
    } catch {
      return [];
    }
  });
}
function ecosystemOf(path) {
  if (/\.(py|pyi|ipynb)$/i.test(path)) return "py";
  if (/\.([cm]?[jt]sx?|vue|svelte|astro)$/i.test(path)) return "js";
  return null;
}
function imports(code, eco) {
  const out = /* @__PURE__ */ new Set();
  if (eco === "py") {
    for (const m of code.matchAll(/^[\s"']*(?:from\s+([\w.]+)\s+import\b|import\s+([^\n#;]+))/gm))
      for (const part of (m[1] ?? m[2]).split(",")) out.add(part.trim().split(/[\s.\\]/)[0]);
  } else {
    for (const m of code.matchAll(/(?:\bfrom\s*|\brequire\(\s*|\bimport\(\s*|\bimport\s+)["'`]([^"'`\n]+)["'`]/g))
      if (!/^[./]/.test(m[1])) out.add(m[1].split("/").slice(0, m[1].startsWith("@") ? 2 : 1).join("/"));
  }
  return out;
}
var uncomment = (code, eco) => code.replace(eco === "py" ? /^\s*#.*$/gm : /^\s*\/\/.*$/gm, "");
var test = (re, s) => re !== void 0 && new RegExp(re).test(s);
function findHits(notes, file, eco, written, whole) {
  const used = imports(whole, eco), hits = [];
  written = uncomment(written, eco);
  whole = uncomment(whole, eco);
  for (const note of notes) {
    if (note.ecosystem !== eco || !note.modules.some((m) => used.has(m))) continue;
    const entries = note.entries.filter((e) => test(e.when, written) && !test(e.unless, written) && (!e.context || test(e.context, whole)));
    if (!entries.length) continue;
    const found = findVersion(file, eco, note.name);
    if (!found) continue;
    const live = entries.filter((e) => atLeast(found.version, e.since)).sort((a, b) => Number(a.kind === "error") - Number(b.kind === "error"));
    if (live.length) hits.push({ note, found, entries: live });
  }
  return hits;
}
var tokens = (s) => Math.ceil(s.length / 3.5);
var LIMIT = 500;
function render(hits) {
  const out = [], shown = [];
  let used = 0;
  for (const { note, found, entries } of hits) {
    const newer = Number(found.version.split(".")[0]) > Number(note.verified.split(".")[0]);
    const head = `${note.name} ${found.version} is ${found.from.includes(".") && !found.from.startsWith(".") ? "locked" : "installed"} here${found.locked ? ` (the lock file says ${found.locked})` : ""}. The code just written uses something that works differently from older versions${newer ? ` (checked on ${note.verified}, not on ${found.version})` : ""}:`;
    const foot = `Source: ${note.source}`;
    let cost = tokens(head + foot);
    const lines = [];
    let cut = 0;
    for (const e of entries) {
      const line = `- ${e.kind === "silent" ? "No error is raised: " : ""}${e.text}`;
      if (used + cost + tokens(line) > LIMIT) {
        cut++;
        continue;
      }
      cost += tokens(line);
      lines.push(line);
      shown.push(`${note.name}/${e.id}`);
    }
    if (lines.length) {
      used += cost;
      out.push([head, ...lines, foot + (cut ? ` (${cut} more: node "${process.argv[1]}" show ${note.name})` : "")].join("\n"));
    }
  }
  return { text: out.length ? out.join("\n\n") : "", shown };
}
function renderAll(note, version) {
  const mine = note.entries.filter((e) => !version || atLeast(version, e.since));
  return [`${note.name}${version ? ` ${version}` : ""}: what changed (checked on ${note.verified}, compared with ${note.old})`, ...mine.map((e) => `- [since ${e.since}, ${e.kind === "silent" ? "no error" : "raises an error"}] ${e.text}`), `Source: ${note.source}`].join("\n");
}

// src/cli.ts
var HERE = dirname2(fileURLToPath(import.meta.url));
var NOTES = resolve2(HERE, "../notes");
var MAX_CODE = 1e5;
var DAY = 864e5;
function hereDocs(cmd) {
  const out = [];
  if (cmd.length > MAX_CODE || !cmd.includes("<<")) return out;
  const lines = cmd.split("\n");
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    if (line.length > 2e3) continue;
    const tag = /<<-?\s*(["']?)(\w+)\1/.exec(line), to = /(?:>|\btee\s)\s*(["']?)([^\s"'<>|;&]+)\1/.exec(line);
    if (!tag) continue;
    const start = n + 1;
    while (++n < lines.length && lines[n].trim() !== tag[2]) ;
    if (to) out.push({ file: to[2], text: lines.slice(start, n).join("\n") });
  }
  return out;
}
function pieces(ev) {
  const i = ev.tool_input ?? {}, cwd = ev.cwd ?? process.cwd();
  if (ev.tool_name === "Bash") {
    return hereDocs(String(i.command ?? "")).map((d) => ({ file: resolve2(cwd, d.file), written: d.text, whole: d.text }));
  }
  const file = i.file_path ? resolve2(cwd, String(i.file_path)) : "";
  if (!file || !ecosystemOf(file)) return [];
  if (typeof i.content === "string") return [{ file, written: i.content, whole: i.content }];
  const written = typeof i.new_string === "string" ? i.new_string : Array.isArray(i.edits) ? i.edits.map((e) => e?.new_string ?? "").join("\n") : "";
  if (!written) return [];
  let whole = written;
  try {
    if (statSync2(file).size <= MAX_CODE) whole = readFileSync3(file, "utf8");
  } catch {
  }
  return [{ file, written, whole }];
}
var Seen = class {
  dir = join3(process.env.CLAUDE_PLUGIN_DATA || join3(tmpdir(), `live-docs-${process.getuid?.() ?? "user"}`), "sessions");
  file;
  ids = /* @__PURE__ */ new Set();
  constructor(session) {
    this.file = join3(this.dir, session.replace(/[^\w-]/g, "").slice(0, 80) || "none");
    try {
      this.ids = new Set(readFileSync3(this.file, "utf8").split("\n"));
    } catch {
    }
  }
  add(ids) {
    ids.forEach((id) => this.ids.add(id));
    for (const d of [dirname2(this.dir), this.dir]) try {
      mkdirSync(d, { mode: 448 });
    } catch {
    }
    writeFileSync(this.file, [...this.ids].join("\n"), { mode: 384 });
    for (const f of readdirSync3(this.dir)) try {
      if (Date.now() - statSync2(join3(this.dir, f)).mtimeMs > 14 * DAY) rmSync(join3(this.dir, f));
    } catch {
    }
  }
};
function onHook(input) {
  if (/^(off|0|false)$/i.test(process.env.LIVE_DOCS ?? "")) return "";
  const ev = JSON.parse(input), notes = loadNotes(NOTES), hits = [];
  for (const p of pieces(ev)) {
    const eco = ecosystemOf(p.file);
    if (eco && p.written.length <= MAX_CODE) hits.push(...findHits(notes, p.file, eco, p.written, p.whole));
  }
  if (!hits.length) return "";
  const seen = new Seen(`${ev.session_id ?? ""}-${ev.agent_id ?? ""}`);
  const fresh = hits.map((h) => ({ ...h, entries: h.entries.filter((e) => !seen.ids.has(`${h.note.name}/${e.id}`)) })).filter((h) => h.entries.length);
  const { text, shown } = render(fresh);
  if (!text) return "";
  try {
    seen.add(shown);
  } catch {
  }
  return JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: text } });
}
function status(cwd) {
  const lines = loadNotes(NOTES).map((n) => {
    const f = findVersion(join3(cwd, "x"), n.ecosystem, n.name);
    if (!f) return `  ${n.name}: not found here, silent`;
    const live = n.entries.filter((e) => atLeast(f.version, e.since)).length;
    return `  ${n.name} ${f.version} (${f.from}${f.locked ? `, lock file says ${f.locked}` : ""}): ${live ? `watching ${live} changes` : "older than the changes, silent"}`;
  });
  return [`live-docs in ${cwd}`, `node ${process.version}, ${lines.length} libraries known, ${process.env.LIVE_DOCS === "off" ? "switched OFF" : "on"}`, ...lines].join("\n");
}
function main(args) {
  const [cmd, name] = args;
  if (cmd === "hook") {
    try {
      const out = onHook(readFileSync3(0, "utf8"));
      if (out) process.stdout.write(out);
    } catch (e) {
      if (process.env.LIVE_DOCS_DEBUG) process.stderr.write(`live-docs: ${e.message}
`);
    }
    return;
  }
  if (cmd === "show" && name) {
    const note = loadNotes(NOTES).find((n) => n.name === name || n.modules.includes(name));
    console.log(note ? renderAll(note, findVersion(join3(process.cwd(), "x"), note.ecosystem, note.name)?.version) : `No note for ${name}. Known: ${loadNotes(NOTES).map((n) => n.name).join(", ")}`);
    return;
  }
  if (cmd === "status") return console.log(status(process.cwd()));
  console.log("live-docs show <library> | live-docs status");
}
if (process.argv[1] && resolve2(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
export {
  onHook,
  pieces
};
