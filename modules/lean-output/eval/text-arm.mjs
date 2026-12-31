// Session-start hook for a comparison arm: adds the text of one file, nothing else.
import { readFileSync } from "node:fs";
const text = readFileSync(process.argv[2], "utf8").replace(/^---[\s\S]*?---\s*/, "");
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));
