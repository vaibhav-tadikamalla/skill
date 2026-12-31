// SessionStart hook: adds the short brief. Any failure means "say nothing".
import { realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
export function brief(webcheckPath) {
    return [
        'plan-check: fit effort to the size of the task.',
        '- Tiny fix: just do it. Otherwise, before coding, list in a few lines (one page at most for large work) what must be true when done, including what the request and the project\'s own docs and conventions only imply.',
        '- Ask only when a wrong guess would change the result and the project does not hold the answer: at most 3 questions, each with a suggested default, before editing.',
        '- Bug: find the cause before fixing, and look for the same fault elsewhere.',
        '- Before saying done, run something that proves each item. Never weaken a test to pass it. After 3 failed tries, stop and say what is still broken.',
        `- Web page: node "${webcheckPath}" <file.html | localhost URL> lists script errors, failed requests, dead buttons and layout faults.`,
    ].join('\n');
}
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
    try {
        if (process.env.PLAN_CHECK !== 'off' && process.env.PLAN_CHECK !== 'gate-only') {
            process.stdout.write(brief(join(dirname(fileURLToPath(import.meta.url)), 'webcheck.js')));
        }
    }
    catch {
        // Claude must carry on normally without us.
    }
}
