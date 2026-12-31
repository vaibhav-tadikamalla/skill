// SessionStart hook: adds the short brief. Any failure means "say nothing".
import { realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
export function brief(webcheckPath) {
    return [
        'plan-check:',
        '- Tiny fix: just do it, nothing extra.',
        '- Otherwise read the project\'s docs and rules first. Then note in 2-5 short lines what must be true at the end, including edge cases and every other place the change touches.',
        '- If a fact only the user can know is missing and a wrong guess would matter, stop before editing and ask: at most 3 questions, each with a suggested default. Do not build a placeholder instead.',
        '- Bug: find the cause before fixing, then read the other code that uses the same part and look for the same fault there.',
        '- Prove those lines with one short run after the last edit. Do not repeat checks that passed. Never weaken a test. After 3 failed tries, stop and say what is still broken.',
        `- Web page: node "${webcheckPath}" <file.html | localhost URL> lists its faults. Add --run '<script>' to test behaviour in it, instead of setting up a browser yourself.`,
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
