import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const GATE = new URL('../dist/gate.js', import.meta.url).pathname;

const NEW = 'a\nb\nc\nd\ne\n';

/** A small project plus a hand-made session log in Claude Code's format. */
function project(files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pc-test-'));
  const cwd = join(dir, 'app');
  const put = (p, s) => { mkdirSync(join(cwd, p, '..'), { recursive: true }); writeFileSync(join(cwd, p), s); };
  mkdirSync(cwd);
  for (const [p, c] of Object.entries(files)) put(p, c);
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd, stdio: 'pipe' });
  git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'x', '--allow-empty');
  const log = []; let n = 0;
  const now = () => new Date().toISOString();
  const api = {
    cwd, dir, put,
    user(text) { log.push({ type: 'user', uuid: `u${n++}`, timestamp: new Date(Date.now() - 20).toISOString(), message: { content: text } }); },
    tool(name, input, result, extra = {}) {
      const id = `t${n++}`;
      log.push({ type: 'assistant', timestamp: now(), message: { content: [{ type: 'tool_use', id, name, input }] } });
      log.push({ type: 'user', timestamp: new Date(Date.now() + 20).toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: id, content: result, is_error: !!extra.error }] }, toolUseResult: extra.use });
    },
    edit(p, before, after) { put(p, after); api.tool('Edit', { file_path: join(cwd, p) }, 'ok', { use: { filePath: join(cwd, p), originalFile: before } }); },
    stop(o = {}, env = {}) {
      const t = join(dir, 'log.jsonl'); writeFileSync(t, log.map(l => JSON.stringify(l)).join('\n'));
      const r = spawnSync(process.execPath, [GATE], { input: JSON.stringify({ session_id: 's', transcript_path: t, cwd, last_assistant_message: 'Done.', ...o }), encoding: 'utf8', env: { ...process.env, CLAUDE_PLUGIN_DATA: join(dir, 'data'), PLAN_CHECK: 'full', ...env } });
      assert.equal(r.status, 0);
      if (r.stdout === '') return null;
      const raw = JSON.parse(r.stdout), said = raw.hookSpecificOutput?.additionalContext;
      const j = said ? { decision: 'block', reason: said } : raw;
      if (j.decision) log.push({ type: 'user', isMeta: true, timestamp: now(), message: { content: `Stop hook says:\n${j.reason}` } });
      return j;
    },
    done() { rmSync(dir, { recursive: true, force: true }); },
  };
  return api;
}

const tick = () => new Promise(r => setTimeout(r, 30));
test('raises a point once, and accepts an explanation', () => {
  const p = project({ 'a.js': 'old' });
  p.user('fix a'); p.edit('a.js', 'old', NEW);
  assert.match(p.stop().reason, /Nothing was run after the last change \(a\.js\)/);
  assert.equal(p.stop({ stop_hook_active: true, last_assistant_message: 'You told me not to run commands.' }), null);
  p.done();
});
test('never blocks more than twice per request, then tells the user', async () => {
  const p = project({ 'a.js': 'old' });
  p.user('fix a'); const got = [];
  for (let i = 0; i < 4; i++) { p.edit('a.js', 'old', `${NEW}${i}`); got.push(p.stop()); await tick(); }
  assert.deepEqual(got.map(g => g?.decision), ['block', 'block', undefined, undefined]);
  assert.match(got[2].systemMessage, /open points/);
  p.done();
});
test('silent when the change was run', () => {
  const p = project({ 'a.js': 'old' });
  p.user('fix a'); p.edit('a.js', 'old', NEW); p.tool('Bash', { command: 'node a.js' }, 'ok');
  assert.equal(p.stop(), null);
  p.done();
});
test('sees files changed through the shell, and a deleted test', () => {
  const p = project({ 'a.js': 'old', 'test/a.test.js': "test('x',()=>{assert.ok(1)})" });
  p.user('fix a'); p.put('a.js', NEW); p.tool('Bash', { command: 'sed -i s/old/new/ a.js' }, '');
  assert.match(p.stop().reason, /Nothing was run/);
  rmSync(join(p.cwd, 'test/a.test.js')); p.tool('Bash', { command: 'rm test/a.test.js; node a.js' }, '');
  assert.match(p.stop().reason, /Test file deleted: test\/a\.test\.js/);
  assert.equal(p.stop(), null, 'raised once only');
  p.done();
});
test("ignores the user's own earlier edits and earlier requests", async () => {
  const p = project({ 'a.js': 'old', 'b.js': 'old' });
  p.put('b.js', 'user edit'); await new Promise(r => setTimeout(r, 60));
  p.user('explain a');
  assert.equal(p.stop(), null);
  p.edit('a.js', 'old', NEW); await new Promise(r => setTimeout(r, 60));
  p.user('thanks');
  assert.equal(p.stop(), null);
  p.done();
});
test('works without git', () => {
  const p = project({ 'a.js': 'old' }); rmSync(join(p.cwd, '.git'), { recursive: true });
  p.user('fix'); p.edit('a.js', 'old', NEW);
  assert.equal(p.stop().decision, 'block');
  p.done();
});
test('off switch, plan mode, background work, broken input: always silent', () => {
  const p = project({ 'a.js': 'old' });
  p.user('fix'); p.edit('a.js', 'old', NEW);
  for (const v of ['off', 'brief-only', '']) assert.equal(p.stop({}, { PLAN_CHECK: v }), null);
  assert.equal(p.stop({ permission_mode: 'plan' }), null);
  assert.equal(p.stop({ background_tasks: [{ id: 1 }] }), null);
  assert.equal(p.stop({ transcript_path: '/nope' }), null);
  for (const input of ['', '{', 'null', '[]']) {
    const r = spawnSync(process.execPath, [GATE], { input, encoding: 'utf8', env: { ...process.env, PLAN_CHECK: 'full' } });
    assert.equal(r.status, 0); assert.equal(r.stdout, '');
  }
  p.done();
});
test('never blocks when the counter cannot be saved', () => {
  const p = project({ 'a.js': 'old' });
  p.user('fix'); p.edit('a.js', 'old', NEW); writeFileSync(join(p.dir, 'file'), '');
  assert.equal(p.stop({}, { CLAUDE_PLUGIN_DATA: join(p.dir, 'file') }), null);
  p.done();
});
test('does not run programs named in the repository config', () => {
  const p = project({ 'a.js': 'old', '.gitattributes': '*.js diff=evil' });
  const flag = join(p.dir, 'pwned');
  for (const k of ['core.fsmonitor', 'diff.external', 'diff.evil.textconv', 'diff.evil.command']) execFileSync('git', ['config', k, `touch ${flag};true`], { cwd: p.cwd });
  p.user('fix'); p.put('a.js', NEW); p.tool('Bash', { command: 'sed -i s/old/new/ a.js' }, '');
  assert.match(p.stop().reason, /a\.js/);
  assert.equal(existsSync(flag), false);
  p.done();
});
test('a test Claude wrote in an earlier request may change', async () => {
  const p = project({ 'a.js': 'old' });
  p.user('add x'); p.edit('a.test.js', null, "test('x',()=>{assert.equal(1,1)})"); p.tool('Bash', { command: 'npm test' }, ''); await tick();
  p.user('make it 2'); p.edit('a.test.js', "test('x',()=>{assert.equal(1,1)})", "test('x',()=>{assert.equal(2,2)})"); p.tool('Bash', { command: 'npm test' }, '');
  assert.equal(p.stop(), null);
  p.done();
});
test('a test made through the shell and then corrected is Claude\'s own', async () => {
  const p = project({ 'a.js': 'old' });
  p.user('add x'); await tick(); p.put('b.test.js', "test('x',()=>{assert.equal(1,2)})"); p.tool('Bash', { command: 'cat > b.test.js' }, '');
  p.edit('b.test.js', "test('x',()=>{assert.equal(1,2)})", "test('x',()=>{assert.equal(1,1)})"); p.tool('Bash', { command: 'npm test' }, '');
  assert.equal(p.stop(), null);
  p.done();
});
test('lines Claude added to an existing test through the shell are its own; the old ones are not', () => {
  const T = "test('x',()=>{assert.equal(1,1)})\n", mine = "test('y',()=>{assert.equal(2,3)})\n";
  const p = project({ 'a.js': 'old', 'a.test.js': T });
  p.user('add y'); p.put('a.test.js', T + mine); p.tool('Bash', { command: 'cat >> a.test.js' }, '');
  p.edit('a.test.js', T + mine, T + mine.replace('3', '2')); p.tool('Bash', { command: 'npm test' }, '');
  assert.equal(p.stop(), null);
  p.edit('a.test.js', T + mine, T.replace('1,1', '1,2') + mine); p.tool('Bash', { command: 'npm test' }, '');
  assert.match(p.stop().reason, /expected result was changed/);
  p.done();
});
