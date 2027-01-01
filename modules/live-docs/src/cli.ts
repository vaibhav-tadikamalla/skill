// live-docs hook            reads a Claude Code hook event on stdin, may print one note
// live-docs show <library>  prints every known change of a library
// live-docs status          explains what live-docs sees in the current folder
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ecosystemOf, findHits, loadNotes, render, renderAll, type Hit } from "./notes.ts";
import { atLeast, findVersion } from "./versions.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const NOTES = resolve(HERE, "../notes");
const MAX_CODE = 100_000;
const DAY = 86_400_000;

/** Files written through the shell: cat > app.py <<EOF ... EOF */
function hereDocs(cmd: string): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  if (cmd.length > MAX_CODE || !cmd.includes("<<")) return out;
  const lines = cmd.split("\n");
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n]!;
    if (line.length > 2000) continue;
    const tag = /<<-?\s*(["']?)(\w+)\1/.exec(line), to = /(?:>|\btee\s)\s*(["']?)([^\s"'<>|;&]+)\1/.exec(line);
    if (!tag) continue;
    const start = n + 1;
    while (++n < lines.length && lines[n]!.trim() !== tag[2]);
    if (to) out.push({ file: to[2]!, text: lines.slice(start, n).join("\n") });
  }
  return out;
}

/** The pieces of code in a tool call: where they live and what was just written. */
export function pieces(ev: any): { file: string; written: string; whole: string }[] {
  const i = ev.tool_input ?? {}, cwd = ev.cwd ?? process.cwd();
  if (ev.tool_name === "Bash") {
    return hereDocs(String(i.command ?? "")).map((d) => ({ file: resolve(cwd, d.file), written: d.text, whole: d.text }));
  }
  const file = i.file_path ? resolve(cwd, String(i.file_path)) : "";
  if (!file || !ecosystemOf(file)) return [];
  if (typeof i.content === "string") return [{ file, written: i.content, whole: i.content }];
  const written = typeof i.new_string === "string" ? i.new_string : Array.isArray(i.edits) ? i.edits.map((e: any) => e?.new_string ?? "").join("\n") : "";
  if (!written) return [];
  let whole = written;
  try { if (statSync(file).size <= MAX_CODE) whole = readFileSync(file, "utf8"); } catch { /* keep the written part */ }
  return [{ file, written, whole }];
}

/** Notes already shown in this session, so that nothing is said twice. */
class Seen {
  private dir = join(process.env.CLAUDE_PLUGIN_DATA || join(tmpdir(), `live-docs-${process.getuid?.() ?? "user"}`), "sessions");
  private file: string;
  ids = new Set<string>();
  constructor(session: string) {
    this.file = join(this.dir, session.replace(/[^\w-]/g, "").slice(0, 80) || "none");
    try { this.ids = new Set(readFileSync(this.file, "utf8").split("\n")); } catch { /* first time */ }
  }
  add(ids: string[]) {
    ids.forEach((id) => this.ids.add(id));
    // Not { recursive: true }: Node can hang for ever on a path that cannot be created, such as one under /proc.
    for (const d of [dirname(this.dir), this.dir]) try { mkdirSync(d, { mode: 0o700 }); } catch { /* exists, or the write below fails */ }
    writeFileSync(this.file, [...this.ids].join("\n"), { mode: 0o600 });
    for (const f of readdirSync(this.dir)) try { if (Date.now() - statSync(join(this.dir, f)).mtimeMs > 14 * DAY) rmSync(join(this.dir, f)); } catch { /* not important */ }
  }
}

export function onHook(input: string): string {
  if (/^(off|0|false)$/i.test(process.env.LIVE_DOCS ?? "")) return "";
  const ev = JSON.parse(input), notes = loadNotes(NOTES), hits: Hit[] = [];
  for (const p of pieces(ev)) {
    const eco = ecosystemOf(p.file);
    if (eco && p.written.length <= MAX_CODE) hits.push(...findHits(notes, p.file, eco, p.written, p.whole));
  }
  if (!hits.length) return "";
  // A subagent has its own context, so it has its own list.
  const seen = new Seen(`${ev.session_id ?? ""}-${ev.agent_id ?? ""}`);
  const fresh = hits.map((h) => ({ ...h, entries: h.entries.filter((e) => !seen.ids.has(`${h.note.name}/${e.id}`)) })).filter((h) => h.entries.length);
  const { text, shown } = render(fresh);
  if (!text) return "";
  try { seen.add(shown); } catch { /* cannot remember it: the note may be shown again */ }
  return JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: text } });
}

function status(cwd: string): string {
  const lines = loadNotes(NOTES).map((n) => {
    const f = findVersion(join(cwd, "x"), n.ecosystem, n.name);
    if (!f) return `  ${n.name}: not found here, silent`;
    const live = n.entries.filter((e) => atLeast(f.version, e.since)).length;
    return `  ${n.name} ${f.version} (${f.from}${f.locked ? `, lock file says ${f.locked}` : ""}): ${live ? `watching ${live} changes` : "older than the changes, silent"}`;
  });
  return [`live-docs in ${cwd}`, `node ${process.version}, ${lines.length} libraries known, ${process.env.LIVE_DOCS === "off" ? "switched OFF" : "on"}`, ...lines].join("\n");
}

function main(args: string[]) {
  const [cmd, name] = args;
  if (cmd === "hook") {
    // Whatever goes wrong, Claude carries on: no output, exit code 0.
    try { const out = onHook(readFileSync(0, "utf8")); if (out) process.stdout.write(out); }
    catch (e) { if (process.env.LIVE_DOCS_DEBUG) process.stderr.write(`live-docs: ${(e as Error).message}\n`); }
    return;
  }
  if (cmd === "show" && name) {
    const note = loadNotes(NOTES).find((n) => n.name === name || n.modules.includes(name));
    console.log(note ? renderAll(note, findVersion(join(process.cwd(), "x"), note.ecosystem, note.name)?.version) : `No note for ${name}. Known: ${loadNotes(NOTES).map((n) => n.name).join(", ")}`);
    return;
  }
  if (cmd === "status") return console.log(status(process.cwd()));
  console.log("live-docs show <library> | live-docs status");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
