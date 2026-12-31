// SessionStart hook: adds the short brief. Any failure means "say nothing".
import { readdirSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
/** A shallow look for web pages, so that other projects do not pay for the web line. */
export function hasPages(dir, depth = 2) {
    let subs = [];
    try {
        for (const e of readdirSync(dir, { withFileTypes: true }).slice(0, 300)) {
            if (e.isFile() && /\.(html?|vue|svelte|jsx|tsx|astro)$/i.test(e.name))
                return true;
            if (e.isDirectory() && !e.name.startsWith('.') && !/^(node_modules|dist|build|vendor|target|venv)$/.test(e.name))
                subs.push(join(dir, e.name));
        }
    }
    catch {
        return false;
    }
    return depth > 0 && subs.slice(0, 40).some(d => hasPages(d, depth - 1));
}
/** The project's own guides, by name. Names come from the project, so only plain ones are passed on. CLAUDE.md is already loaded. */
export function docs(dir) {
    const list = (sub) => {
        try {
            return readdirSync(join(dir, sub), { withFileTypes: true }).filter(e => e.isFile() && /^[\w.-]{1,40}\.(md|rst|adoc)$/i.test(e.name)).map(e => sub + e.name).sort();
        }
        catch {
            return [];
        }
    };
    return [...list(''), ...list('docs/')].filter(f => !/(^|\/)(claude|license|licence|changelog|code_of_conduct|security-policy)\b/i.test(f)).slice(0, 8);
}
export function brief(webcheckPath, web, guides = []) {
    return [
        'plan-check:',
        '- Tiny fix (a typo, a text, one value): edit, then answer. No plan, no test run; skip the rest of this list.',
        `- Otherwise read the project's docs and rules first${guides.length ? ` (here: ${guides.join(', ')}; open those that may bear on the task before you edit)` : ''}. Then note in 2-5 short lines what must be true at the end, including edge cases and every other place the change touches.`,
        '- If a fact only the user can know is missing and a wrong guess would matter, stop before editing and ask: at most 3 questions, each with a suggested default. Do not build a placeholder instead.',
        '- Bug: find the cause before fixing, then read the other code that uses the same part and look for the same fault there.',
        '- Add few, short tests, and prove those lines with one short run after the last edit. Do not repeat checks that passed. Never weaken a test. After 3 failed tries, stop and say what is still broken.',
        ...(!web ? [] : [`- Web page: node "${webcheckPath}" <file.html | localhost URL> lists its faults. Add --run '<script>' to test behaviour in it, instead of setting up a browser yourself.`]),
    ].join('\n');
}
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
    try {
        if (process.env.PLAN_CHECK !== 'off' && process.env.PLAN_CHECK !== 'gate-only') {
            process.stdout.write(brief(join(dirname(fileURLToPath(import.meta.url)), 'webcheck.js'), hasPages(process.cwd()), docs(process.cwd())));
        }
    }
    catch {
        // Claude must carry on normally without us.
    }
}
