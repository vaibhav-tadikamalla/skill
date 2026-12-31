// node eval/trace.mjs <run log.jsonl> [max chars]   short view of what Claude did in one run
import { readFileSync } from "node:fs";
const max = Number(process.argv[3] ?? 500);
for (const l of readFileSync(process.argv[2], "utf8").split("\n")) {
  let e; try { e = JSON.parse(l); } catch { continue; }
  if (e.subtype === "hook_response" && (e.stdout || e.output)) console.log("NOTE", (e.stdout || e.output).slice(0, max));
  for (const b of e.message?.content ?? []) {
    if (b.type === "tool_use") console.log("TOOL", b.name, JSON.stringify(b.input.command ?? b.input.content ?? b.input.new_string ?? b.input.file_path ?? b.input).slice(0, max));
    if (b.type === "text" && e.type === "assistant") console.log("SAYS", b.text.slice(0, max));
    if (b.type === "tool_result") console.log("  ->", JSON.stringify(b.content).slice(0, max / 2));
  }
}
