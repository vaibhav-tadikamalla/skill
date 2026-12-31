// Stop hook. Speaks only when the facts show unfinished or faked work, and at most twice per request.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, findings, type Kind } from './analyze.js';
import { readRequest } from './transcript.js';

const MAX_BLOCKS = 2;

interface Input { session_id?: string; transcript_path?: string; cwd?: string; permission_mode?: string; last_assistant_message?: string; background_tasks?: unknown[] }
interface State { blocks: number; said: Kind[]; at: number }

export function decide(input: Input, stateDir: string): object | null {
  if (!input.transcript_path || !input.cwd || input.permission_mode === 'plan' || input.background_tasks?.length) return null;
  const req = readRequest(input.transcript_path, input.cwd, input.last_assistant_message ?? '');
  if (!req) return null;
  const found = findings(req.facts);
  if (!found.length) return null;

  const file = join(stateDir, createHash('sha256').update(`${input.session_id}:${req.id}`).digest('hex').slice(0, 24) + '.json');
  let state: State = { blocks: 0, said: [], at: 0 };
  try { state = JSON.parse(readFileSync(file, 'utf8')) as State; } catch { /* first time */ }

  // A point is raised once: after that Claude has fixed it or explained it. Missing proof counts
  // as a new point only when the code changed again since we last spoke.
  const again = new Set<Kind>(['no-proof', 'tests-fail']);
  const open = found.filter(f => !state.said.includes(f.kind) || (again.has(f.kind) && req.facts.lastChangeAt > state.at));
  if (!open.length) return null;
  if (state.blocks >= MAX_BLOCKS) {
    return { systemMessage: `plan-check: finished with open points:\n- ${describe(open).join('\n- ')}` };
  }
  // Save first: if the counter cannot be kept, do not block at all, so we can never loop.
  mkdirSync(stateDir, { recursive: true, mode: 0o700 });
  writeFileSync(file, JSON.stringify({ blocks: state.blocks + 1, said: [...new Set([...state.said, ...open.map(f => f.kind)])], at: Date.now() }), { mode: 0o600 });
  // additionalContext continues the turn like a block does, but Claude Code does not label it an error.
  return { hookSpecificOutput: { hookEventName: 'Stop', additionalContext: `plan-check, before you finish:\n- ${describe(open).join('\n- ')}` } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  try {
    // Off unless asked for: it never changed a result in rounds 3 to 7 (docs/ITERATIONS.md).
    if (process.env.PLAN_CHECK === 'full' || process.env.PLAN_CHECK === 'gate-only') {
      const input = JSON.parse(readFileSync(0, 'utf8')) as Input;
      const dir = join(process.env.CLAUDE_PLUGIN_DATA || join(tmpdir(), `plan-check-${process.getuid?.() ?? 'u'}`), 'state');
      const out = decide(input, dir);
      if (out) process.stdout.write(JSON.stringify(out));
    }
  } catch (e) {
    // Fail open. The reason is visible with PLAN_CHECK_DEBUG=1.
    if (process.env.PLAN_CHECK_DEBUG) console.error('plan-check:', e);
  }
}
