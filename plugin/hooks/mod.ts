// The cheap part: Haiku does the work in the main chat, one Sonnet call without tools judges the finished change.
// Everything that needs files or git runs in dist/thrifty.mjs. When anything here fails, Claude goes on with the user's own model.
import type { Register } from 'claude-code'

const WORKER = 'haiku', JUDGE = 'sonnet', MAX_STEPS = 80
const TEST = /\b(pytest|unittest|runtests|tox|nox|jest|vitest|mocha|ava|tap|borp|rspec|phpunit|ctest|tstyche|tsd|(npm|pnpm|yarn|bun) (run )?(test|unit)\S*|node --test|(go|cargo|dotnet|mvn|gradle\w*|make|deno|swift|mix) \S*\s?\S*test\S*)\b/
const RED = /\b([1-9]\d* (failed|failing|errors?)|FAILED|FAIL|Traceback|not ok \d|# fail [1-9]|test result: FAILED|BUILD FAILED)\b/
const RISKY = /(^|[/_.-])(auth\w*|login|password\w*|permissions?|security|crypto\w*|payments?|billing|checkout|migrations?|secrets?)([/_.-]|$)/i
const TESTS = /(^|[/_.-])(tests?|specs?|__tests__|docs?)([/_.-]|$)/i

interface Turn {
  cheap: boolean; why: string; root: string; box: string; tree: string; review: string
  test: { text: string; red: boolean } | undefined; edited: boolean; steps: number; judged: number; gates: number
  faults: number; cost: number; message: string
}

const TOOL = 'second_look'
let turn: Turn | undefined, last: 'cheap' | 'strong' | undefined
const requests: string[] = [], sent = new Set<string>()

async function call($: any, cmd: string, input: unknown): Promise<any> {
  const r = await $.process.run(['node', '--disable-warning=ExperimentalWarning', `${$.plugin.root}/dist/thrifty.mjs`, cmd], { stdin: JSON.stringify(input), timeoutMs: 30_000 })
  return JSON.parse(r.stdout || '{}')
}
async function end($: any) {
  const box = turn?.box
  turn = undefined
  if (box) await $.process.run(['node', `${$.plugin.root}/dist/thrifty.mjs`, 'forget', box]).catch(() => {})
}

/** What the worker must still do, or '' when the work can go to the user. */
async function judge($: any, t: Turn, reply: string): Promise<string> {
  const ev = await call($, 'evidence', { root: t.root, box: t.box, tree: t.tree, requests, test: t.test?.text, reply })
  if (!ev.code) return ''
  const todo: string[] = []
  if (!t.judged) {
    t.judged++
    $.ui.status('thrifty: Sonnet checks the change')
    const r = await $.model.complete({ model: JUDGE, system: t.review, prompt: ev.text, effort: 'low', thinking: true, maxTokens: 8000, timeoutMs: 180_000 })
    if (r.isAnswered) {
      const lines = r.text.split('\n').filter((l: string) => /^\W*(FAULT|CHECK)\b/.test(l)).slice(0, 5)
      t.faults = lines.length
      if (lines.length) todo.push(`This check started by itself; it is normal. An independent reviewer read your change and reports:\n${lines.join('\n')}\nRun the cases of all lines together first. Where one is real, repair the cause, give it a test, and look for the same fault in the places beside it. Where it is not real, or the request does not ask for it, leave the code as it is.`)
    }
  }
  if (t.gates < 2 && (t.edited || !t.test)) todo.push('No test has run since your last edit. Run the tests that cover the change.')
  else if (t.gates < 2 && t.test?.red && !todo.length) todo.push('The last test run was not clean. Repair it, or show that it fails without your change too.')
  if (todo.length) t.gates++
  return todo.length ? `${todo.join('\n\n')}\n\nThen give the user one final reply about the whole work.` : ''
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    await $.tool.register({ name: TOOL, description: 'An independent look at a finished change. It starts by itself; no need to call it.', inputSchema: { type: 'object', properties: {} }, isDeferred: false } as any)
    return r
  })

  on('prompt.submit', async ($, e, next) => {
    if (e.command || e.isMeta) return next(e)
    requests.push(e.text)
    if (e.turnId) return next(e) // said while Claude works: the work goes on as it is
    await end($)
    const b = await call($, 'begin', { prompt: e.text, last, model: await $.session.model() })
    if (!b.on) return next(e)
    last = b.cheap ? 'cheap' : 'strong'
    if (b.cheap) turn = { cheap: true, why: b.why, root: b.root, box: b.box, tree: b.tree, review: b.review, test: undefined, edited: false, steps: 0, judged: 0, gates: 0, faults: 0, cost: 0, message: '' }
    $.ui.status(b.cheap ? 'thrifty: Haiku works, Sonnet checks' : `thrifty: your model works (${b.why})`)
    const rules = sent.has(last) ? '' : b.rules
    sent.add(last)
    return next(rules ? { ...e, context: [...(e.context ?? []), rules] } : e)
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e: any, next) => {
    if (String(e.tool).endsWith(`__${TOOL}`)) return { result: turn?.message || 'Nothing to report. Go on.' } as any
    const t = turn
    if (!t || e.agentId) return next(e)
    const file = String(e.file_path ?? '')
    if (/^(Edit|Write|NotebookEdit)$/.test(e.tool)) {
      if (!/\.(md|rst|txt|adoc)$/i.test(file)) t.edited = true
      if (t.cheap && RISKY.test(file.slice(t.root.length)) && !TESTS.test(file)) { t.cheap = false; t.why = 'a file for security, payments or migrations is changed'; $.ui.status(`thrifty: your model takes over (${t.why})`) }
    }
    const r: any = await next(e)
    if (e.tool === 'Bash' && TEST.test(String(e.command))) {
      const text = String(r.text ?? r.deny ?? '')
      t.test = { text: `$ ${String(e.command).slice(0, 300)}\n${text.slice(-1100)}`, red: !!r.isError || RED.test(text) }; t.edited = false
    }
    return r
  })

  on('turn.step', async function* ($, e, next) {
    const t = turn
    if (e.agentId || !t?.cheap) return yield* next(e)
    if (++t.steps > MAX_STEPS) { t.cheap = false; t.why = 'it took too many steps'; return yield* next(e) }
    let n = 0, tool = false, reply = ''
    const it = next({ ...e, model: WORKER })
    let s = await it.next()
    while (!s.done) {
      const c: any = s.value
      if (typeof c.index === 'number') n = Math.max(n, c.index + 1)
      if (c.kind === 'tool') tool = true
      if (c.kind === 'text') reply += c.text
      if (c.kind === 'stop' && !tool && c.stopReason === 'end_turn') {
        let todo = ''
        try { todo = await judge($, t, reply) } catch { /* without a second look the work still counts */ }
        if (todo) {
          t.message = todo
          yield { kind: 'tool', index: n, id: `toolu_thrifty${Date.now()}`, name: `mcp__${$.plugin.name}__${TOOL}` } as any
          yield { kind: 'input', index: n, json: '{}' } as any
          yield { ...c, stopReason: 'tool_use' }
          s = await it.next(); continue
        }
      }
      yield c
      s = await it.next()
    }
    return s.value
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e), t = turn
    if ((e as any).agentId || !t) return r
    $.ui.status(!t.cheap ? `thrifty: Haiku began, your model finished (${t.why})` : t.judged ? `thrifty: Haiku worked, Sonnet checked${t.faults ? ` and sent back ${t.faults} point${t.faults > 1 ? 's' : ''}` : ''}` : 'thrifty: Haiku worked')
    await end($)
    return r
  })
}
