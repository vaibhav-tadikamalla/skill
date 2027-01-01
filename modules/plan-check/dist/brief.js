// SessionStart hook: prints four lines that Claude reads before the first request. Each line earned its place, see docs/ITERATIONS.md.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const BRIEF = `plan-check:
- A typo, a text or one value: edit, then answer. Nothing below applies.
- Otherwise open the project's guides before you run or edit anything. Every rule in them that touches the job is part of the job.
- The same fault in other places is part of the job too: search for it and fix it now. Do not only report it.
- If the job needs a decision that only the user can make (an amount, a limit, how often), stop and ask before you edit anything, with a suggested default. Do not do the easy half, and build no placeholder.`;
try {
    if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1]) && process.env.PLAN_CHECK !== 'off')
        process.stdout.write(BRIEF);
}
catch {
    // Claude must carry on normally without us.
}
