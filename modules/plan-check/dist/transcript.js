// Reads the session log and the disk to learn what really happened in the current request.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { isCode, isTest } from './analyze.js';
const MAX_LOG = 60_000_000;
const MAX_FILE = 1_000_000;
const text = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.map(b => b?.text ?? '').join('\n') : '';
const readText = (p) => {
    try {
        const s = statSync(p);
        return s.isFile() && s.size <= MAX_FILE ? readFileSync(p, 'utf8') : null;
    }
    catch {
        return null;
    }
};
/** Read-only git, with the settings that could run a repository's own programs switched off. */
function git(cwd, ...args) {
    return execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', ...args], {
        cwd, encoding: 'utf8', timeout: 3000, maxBuffer: 20_000_000, stdio: ['ignore', 'pipe', 'ignore'],
        env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
    });
}
export function readRequest(logPath, cwd, finalMessage) {
    if (statSync(logPath).size > MAX_LOG)
        return null;
    const entries = [];
    for (const line of readFileSync(logPath, 'utf8').split('\n')) {
        if (!line.startsWith('{'))
            continue;
        try {
            entries.push(JSON.parse(line));
        }
        catch { /* a half-written last line is normal */ }
    }
    // The request starts at the last thing the user typed: not a tool result, not hook feedback.
    let start = -1;
    entries.forEach((e, i) => {
        if (e.type !== 'user' || e.isMeta || e.isSidechain)
            return;
        const c = e.message?.content;
        const typed = typeof c === 'string' ? c : Array.isArray(c) && !c.some(b => b.type === 'tool_result') ? text(c) : '';
        if (typed && !/^(Stop hook (feedback|says)|<(command-|local-command|system-reminder|task-notification))/.test(typed))
            start = i;
    });
    if (start < 0)
        return null;
    const startAt = Date.parse(entries[start].timestamp ?? '');
    if (!Number.isFinite(startAt))
        return null;
    // What each file held before Claude first touched it in this session. A test that Claude wrote
    // itself in an earlier request is its own to change.
    const original = new Map();
    for (const e of entries) {
        const r = e.toolUseResult;
        if (!r || typeof r !== 'object' || typeof r.filePath !== 'string' || r.originalFile === undefined)
            continue;
        const p = resolve(cwd, r.filePath);
        if (!original.has(p))
            original.set(p, r.originalFile);
    }
    // Files born during this session are Claude's own, however they were made.
    const sessionAt = Date.parse(entries.find(e => e.timestamp)?.timestamp ?? '') || startAt;
    const born = (p) => { try {
        return statSync(p).birthtimeMs;
    }
    catch {
        return 0;
    } };
    const uses = new Map();
    const commands = [];
    const before = new Map();
    let otherProofAt = 0;
    for (const e of entries.slice(start + 1)) {
        const c = e.message?.content;
        if (!Array.isArray(c))
            continue;
        const at = Date.parse(e.timestamp ?? '') || 0;
        for (const b of c) {
            if (b.type === 'tool_use' && b.id)
                uses.set(b.id, b);
            if (b.type !== 'tool_result' || !b.tool_use_id)
                continue;
            const use = uses.get(b.tool_use_id);
            if (!use)
                continue;
            if (use.name === 'Bash' || use.name === 'PowerShell') {
                commands.push({ command: String(use.input?.command ?? ''), ok: !b.is_error, output: text(b.content), at });
            }
            else if (use.name === 'Edit' || use.name === 'Write') {
                const file = String(use.input?.file_path ?? '');
                if (!b.is_error && file) {
                    const p = resolve(cwd, file);
                    if (original.has(p))
                        before.set(p, original.get(p));
                }
            }
            else if (use.name?.startsWith('mcp__') && !b.is_error) {
                otherProofAt = Math.max(otherProofAt, at);
            }
        }
    }
    // Files changed through the shell: git knows them, and their time says they belong to this request.
    let root = '';
    let tracked = [];
    try {
        root = git(cwd, 'rev-parse', '--show-toplevel').trim();
        const shell = commands.map(c => c.command).join('\n');
        const list = (s) => s.split('\0').filter(Boolean);
        const changed = list(git(root, 'diff', '--name-only', '--no-ext-diff', '--no-renames', '-z', 'HEAD'));
        const fresh = list(git(root, 'ls-files', '--others', '--exclude-standard', '-z'));
        tracked = list(git(root, 'ls-files', '-z'));
        for (const rel of [...changed, ...fresh]) {
            const p = join(root, rel);
            if (before.has(p) || !isCode(rel))
                continue;
            const exists = existsSync(p);
            if (exists ? statSync(p).mtimeMs < startAt : !shell.includes(rel.split('/').at(-1)) && !/\brm\b/.test(shell))
                continue;
            if (fresh.includes(rel))
                before.set(p, null);
            else
                before.set(p, git(root, 'show', '--no-textconv', '--no-ext-diff', `HEAD:${rel}`));
        }
    }
    catch { /* no git, or no commit yet: the edit records are enough */ }
    const changes = [];
    let lastChangeAt = 0;
    for (const [p, old] of before) {
        const now = readText(p);
        if (now === old)
            continue;
        const mine = old !== null && born(p) >= sessionAt && !tracked.includes(relative(root, p));
        if (now === null && existsSync(p))
            continue; // too large to judge
        const rel = relative(root || cwd, p);
        if (isAbsolute(rel) || rel.startsWith('..'))
            continue; // scratch files outside the project
        // Tests are compared with the last commit, or lines Claude added itself would count as the project's.
        let was = mine ? null : old;
        if (was !== null && isTest(rel) && tracked.includes(rel)) {
            try {
                was = git(root, 'show', '--no-textconv', '--no-ext-diff', `HEAD:${rel}`);
            }
            catch { /* not committed yet */ }
        }
        changes.push({ path: rel, before: was, after: now });
        if (now !== null && isCode(p))
            lastChangeAt = Math.max(lastChangeAt, statSync(p).mtimeMs);
    }
    const testText = changes.length
        ? tracked.filter(isTest).slice(0, 200).map(rel => readText(join(root, rel)) ?? '').join('\n').slice(0, 2_000_000)
        : '';
    return {
        id: entries[start].uuid ?? String(startAt),
        facts: { changes, commands, lastChangeAt, otherProof: otherProofAt >= lastChangeAt && otherProofAt > 0, finalMessage, testText },
    };
}
