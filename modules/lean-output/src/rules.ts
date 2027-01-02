// SessionStart and SubagentStart: adds rules.md. The text never changes, so prompt caching keeps working.
import { readFileSync } from "node:fs";

try {
  if (!/^off$/i.test(process.env.LEAN_OUTPUT ?? "")) {
    const event = JSON.parse(readFileSync(0, "utf8")) as { hook_event_name?: string };
    const rules = readFileSync(new URL("../rules.md", import.meta.url), "utf8").trim();
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: event.hook_event_name ?? "SessionStart", additionalContext: rules },
    }));
  }
} catch { /* no rules, Claude works as usual */ }
