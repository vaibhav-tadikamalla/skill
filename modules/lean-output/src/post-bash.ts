// PostToolUse: trims long, repetitive output of a successful command. The full text is saved first.
// Any problem ends silently with exit code 0, and Claude keeps the original output.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readsOnPurpose, trim } from "./filter.js";

interface Event {
  session_id?: string;
  transcript_path?: string;
  tool_name?: string;
  tool_input?: { command?: string; file_path?: string };
  tool_response?: { stdout?: string; stderr?: string; interrupted?: boolean; isImage?: boolean; persistedOutputPath?: string };
}

const SAVED = /lean-([0-9a-f]{12})-[0-9a-f]{8}\.txt/g;
const hash = (s: string, n: number): string => createHash("sha256").update(s).digest("hex").slice(0, n);

function main(): void {
  if (/^(off|rules)$/i.test(process.env.LEAN_OUTPUT ?? "")) return;
  const event = JSON.parse(readFileSync(0, "utf8")) as Event;
  const { transcript_path: transcript, session_id: session } = event;
  if (!transcript || !session || !/^[\w-]+$/.test(session)) return;
  // Claude Code's own folder for saved output: Claude may read it, and it is cleaned up with the session.
  const dir = join(dirname(transcript), session, "tool-results");

  // Claude opened a saved output, so trimming that command was a mistake: stop trimming it in this session.
  const opened = `${event.tool_input?.command ?? ""} ${event.tool_input?.file_path ?? ""}`.matchAll(SAVED);
  let readBack = false;
  for (const [, id] of opened) {
    readBack = true;
    if (existsSync(dir)) writeFileSync(join(dir, `lean-${id}.keep`), "", { mode: 0o600 });
  }
  if (readBack || event.tool_name !== "Bash") return;

  const command = event.tool_input?.command ?? "";
  const r = event.tool_response;
  if (!r || typeof r.stdout !== "string" || r.interrupted || r.isImage || r.persistedOutputPath || readsOnPurpose(command)) return;
  const result = trim(r.stdout);
  if (!result) return;
  const id = hash(command, 12);
  if (existsSync(join(dir, `lean-${id}.keep`))) return;

  const file = join(dir, `lean-${id}-${hash(r.stdout, 8)}.txt`);
  // Not recursive: that call can loop forever on some file systems. The transcript folder must already exist.
  for (const d of [dirname(dir), dir]) if (!existsSync(d)) mkdirSync(d, { mode: 0o700 });
  writeFileSync(file, r.stdout, { mode: 0o600 });
  const note = `[lean-output: ${result.dropped} repeated lines left out; full output with these line numbers: ${file}]`;
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PostToolUse", updatedToolOutput: { ...r, stdout: `${result.text}\n${note}` } },
  }));
}

try { main(); } catch { /* the original output stays */ }
