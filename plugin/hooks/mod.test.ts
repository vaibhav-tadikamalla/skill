import { expect, test } from 'claude-code/testing'

const BEGIN = { on: true, cheap: true, why: 'work', root: '/p', box: '/tmp/thrifty-x', tree: 't', rules: 'RULES', review: 'JUDGE' }

/** Stands for the engine. `says` is what the model does in each step: 'done' ends the turn, 'work' calls a tool. */
function engine(on: any, o: { begin?: unknown; code?: boolean; judge?: string; fail?: boolean }, says: string[]) {
  const seen = { models: [] as string[], asked: [] as any[], context: [] as any[], ran: [] as string[], step: 0 }
  on('tool.register', () => ({ value: {} })); on('ui.status', () => ({ value: undefined })); on('session.model', () => ({ value: 'claude-sonnet-5-6' }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('process.run', (_: any, e: any) => {
    const cmd = e.argv.find((a: string) => /^(begin|evidence|forget)$/.test(a)); seen.ran.push(cmd)
    if (o.fail) throw new Error('no node here')
    return { value: { exitCode: 0, stderr: '', stdout: JSON.stringify(cmd === 'begin' ? o.begin ?? BEGIN : { files: ['a.js'], code: o.code ?? true, text: 'EVIDENCE' }) } }
  })
  on('model.complete', (_: any, e: any) => { seen.asked.push(e); return { value: { isAnswered: true, text: o.judge ?? 'OK', usage: {} } } })
  on('prompt.submit', (_: any, e: any) => { seen.context.push(e.context); return { text: e.text } })
  on('tool.call', () => ({ result: {}, text: '5 passed' }))
  on('turn.complete', (_: any, e: any) => ({ text: e.text ?? '' }))
  on('turn.step', async function* (_: any, e: any) {
    seen.models.push(e.model)
    if (says[seen.step++] === 'work') { yield { kind: 'tool', index: 0, id: 'x', name: 'Bash' }; yield { kind: 'stop', stopReason: 'tool_use', usage: null } }
    else { yield { kind: 'text', index: 0, text: 'finished' }; yield { kind: 'stop', stopReason: 'end_turn', usage: null } }
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage: null }
  })
  return seen
}
const say = ($: any, text: string) => $.prompt.submit({ text, wait: false, origin: { kind: 'user' } })
async function step($: any, more: object = {}): Promise<any[]> { const out: any[] = []; for await (const c of $.turn.step({ turnId: 't1', index: 0, model: 'claude-sonnet-5-6', messageCount: 1, ...more })) out.push(c); return out }
const names = (cs: any[]) => cs.filter(c => c.kind === 'tool').map(c => c.name)
const look = ($: any) => $.tool.call({ tool: 'mcp__thrifty__second_look' })

test('the cheap model works, a fault sends it back once, then the work goes to the user', async ($: any, on: any) => {
  const seen = engine(on, { judge: 'Some words\nFAULT a.js: wrong | case: 0 gives 1, must give 0' }, ['work', 'done', 'done'])
  await say($, 'fix it'); expect(seen.context[0]).toEqual(['RULES'])
  await step($); await $.tool.call({ tool: 'Edit', file_path: '/p/a.js' }); await $.tool.call({ tool: 'Bash', command: 'npm test' })
  const end = await step($)
  expect(names(end)).toEqual(['mcp__thrifty__second_look']); expect(end.at(-1).stopReason).toBe('tool_use')
  expect(seen.asked.length).toBe(1); expect(seen.asked[0].system).toBe('JUDGE'); expect(seen.asked[0].model).toBe('sonnet')
  const told = (await look($)).result
  expect(told.includes('0 gives 1')).toBe(true); expect(told.includes('Some words')).toBe(false)
  expect(names(await step($))).toEqual([]); expect(seen.asked.length).toBe(1)
  expect(seen.models).toEqual(['haiku', 'haiku', 'haiku'])
})
test('clean work with a clean test run goes straight to the user', async ($: any, on: any) => {
  const seen = engine(on, {}, ['done'])
  await say($, 'fix it'); await $.tool.call({ tool: 'Edit', file_path: '/p/a.js' }); await $.tool.call({ tool: 'Bash', command: 'python -m pytest -q x.py' })
  expect(names(await step($))).toEqual([]); expect(seen.asked.length).toBe(1)
})
test('work that was not tested is sent back, without a paid fault', async ($: any, on: any) => {
  engine(on, {}, ['done', 'done', 'done'])
  await say($, 'fix it'); await $.tool.call({ tool: 'Edit', file_path: '/p/a.js' })
  expect(names(await step($)).length).toBe(1); expect((await look($)).result.includes('No test has run')).toBe(true)
  expect(names(await step($)).length).toBe(1); expect(names(await step($)).length).toBe(0)
})
test('nothing changed in code: no second look', async ($: any, on: any) => {
  const seen = engine(on, { code: false }, ['done'])
  await say($, 'fix it'); expect(names(await step($))).toEqual([]); expect(seen.asked.length).toBe(0)
})
test('risky work, helpers and a switched-off part keep the user\'s model', async ($: any, on: any) => {
  const seen = engine(on, { begin: { ...BEGIN, cheap: false, why: 'security' } }, ['done', 'done'])
  await say($, 'fix the login'); await step($); expect(seen.models).toEqual(['claude-sonnet-5-6']); expect(seen.ran).toEqual(['begin'])
})
test('a helper keeps its own model', async ($: any, on: any) => {
  const seen = engine(on, {}, ['done'])
  await say($, 'fix it'); await step($, { agentId: 'a1' }); expect(seen.models).toEqual(['claude-sonnet-5-6'])
})
test('an edit to a file for security hands the rest to the user\'s model', async ($: any, on: any) => {
  const seen = engine(on, {}, ['work', 'done'])
  await say($, 'fix it'); await step($); await $.tool.call({ tool: 'Edit', file_path: '/p/src/auth/session.js' }); await step($)
  expect(seen.models).toEqual(['haiku', 'claude-sonnet-5-6'])
})
test('when its program can not start, Claude works as without it', async ($: any, on: any) => {
  const seen = engine(on, { fail: true }, ['done'])
  await say($, 'fix it'); expect(seen.context.length).toBe(1); await step($); expect(seen.models).toEqual(['claude-sonnet-5-6'])
})
