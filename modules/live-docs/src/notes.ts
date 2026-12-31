import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { atLeast, findVersion, type Ecosystem, type Found } from "./versions.ts";

export interface Entry { id: string; since: string; kind: "silent" | "error"; when: string; unless?: string; context?: string; text: string }
export interface Note { ecosystem: Ecosystem; name: string; modules: string[]; released: string; old: string; verified: string; source: string; entries: Entry[] }
export interface Hit { note: Note; found: Found; entries: Entry[] }

export function loadNotes(dir: string): Note[] {
  return readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => { try { return [JSON.parse(readFileSync(join(dir, f), "utf8")) as Note]; } catch { return []; } });
}

export function ecosystemOf(path: string): Ecosystem | null {
  if (/\.(py|pyi|ipynb)$/i.test(path)) return "py";
  if (/\.([cm]?[jt]sx?|vue|svelte|astro)$/i.test(path)) return "js";
  return null;
}

/** Package names imported by the code. */
export function imports(code: string, eco: Ecosystem): Set<string> {
  const out = new Set<string>();
  if (eco === "py") {
    for (const m of code.matchAll(/^[\s"']*(?:from\s+([\w.]+)\s+import\b|import\s+([^\n#;]+))/gm))
      for (const part of (m[1] ?? m[2]!).split(",")) out.add(part.trim().split(/[\s.\\]/)[0]!);
  } else {
    for (const m of code.matchAll(/(?:\bfrom\s*|\brequire\(\s*|\bimport\(\s*|\bimport\s+)["'`]([^"'`\n]+)["'`]/g))
      if (!/^[./]/.test(m[1]!)) out.add(m[1]!.split("/").slice(0, m[1]!.startsWith("@") ? 2 : 1).join("/"));
  }
  return out;
}

const uncomment = (code: string, eco: Ecosystem) => code.replace(eco === "py" ? /^\s*#.*$/gm : /^\s*\/\/.*$/gm, "");
const test = (re: string | undefined, s: string) => re !== undefined && new RegExp(re).test(s);

/**
 * @param written what Claude just wrote; the old form must be in here
 * @param whole   the whole file, used for imports and context
 */
export function findHits(notes: Note[], file: string, eco: Ecosystem, written: string, whole: string): Hit[] {
  const used = imports(whole, eco), hits: Hit[] = [];
  written = uncomment(written, eco); whole = uncomment(whole, eco);
  for (const note of notes) {
    if (note.ecosystem !== eco || !note.modules.some((m) => used.has(m))) continue;
    const entries = note.entries.filter((e) => test(e.when, written) && !test(e.unless, written) && (!e.context || test(e.context, whole)));
    if (!entries.length) continue;
    const found = findVersion(file, eco, note.name);
    if (!found) continue; // version not known exactly: say nothing
    const live = entries.filter((e) => atLeast(found.version, e.since)).sort((a, b) => Number(a.kind === "error") - Number(b.kind === "error"));
    if (live.length) hits.push({ note, found, entries: live });
  }
  return hits;
}

/** Rough count, on the high side for code. */
export const tokens = (s: string) => Math.ceil(s.length / 3.5);
export const LIMIT = 500;

export function render(hits: Hit[]): { text: string; shown: string[] } {
  const out: string[] = [], shown: string[] = [];
  let used = 0;
  for (const { note, found, entries } of hits) {
    const newer = Number(found.version.split(".")[0]) > Number(note.verified.split(".")[0]);
    const head = `${note.name} ${found.version} is ${found.from.includes(".") && !found.from.startsWith(".") ? "locked" : "installed"} here${found.locked ? ` (the lock file says ${found.locked})` : ""}. The code just written uses something that works differently from older versions${newer ? ` (checked on ${note.verified}, not on ${found.version})` : ""}:`;
    const foot = `Source: ${note.source}`;
    let cost = tokens(head + foot);
    const lines: string[] = [];
    let cut = 0;
    for (const e of entries) {
      const line = `- ${e.kind === "silent" ? "No error is raised: " : ""}${e.text}`;
      if (used + cost + tokens(line) > LIMIT) { cut++; continue; }
      cost += tokens(line); lines.push(line); shown.push(`${note.name}/${e.id}`);
    }
    if (lines.length) { used += cost; out.push([head, ...lines, foot + (cut ? ` (${cut} more: node "${process.argv[1]}" show ${note.name})` : "")].join("\n")); }
  }
  return { text: out.length ? out.join("\n\n") : "", shown };
}

export function renderAll(note: Note, version?: string): string {
  const mine = note.entries.filter((e) => !version || atLeast(version, e.since));
  return [`${note.name}${version ? ` ${version}` : ""}: what changed (checked on ${note.verified}, compared with ${note.old})`, ...mine.map((e) => `- [since ${e.since}, ${e.kind === "silent" ? "no error" : "raises an error"}] ${e.text}`), `Source: ${note.source}`].join("\n");
}
