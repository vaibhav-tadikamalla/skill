// The one hook program. Claude Code starts it once per event; the parts run inside it in a fixed order.
// Whatever goes wrong, it prints nothing and exits 0, so Claude carries on as usual.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { active, config, forgetModel, log, rememberedModel, rememberModel, type Config, type Profile } from './config.ts'
import { control } from './control.ts'
import { answer } from './map/lookup.ts'
import { building, claim, discard, projectRoot, release, sourceFiles, Store } from './map/store.ts'
import { evidence, forget, snapshot } from './evidence.ts'
import { route } from './route.ts'
import { profileFor, reviewRules, rulesFor, startText } from './texts.ts'

// Below this many source files plain search is cheaper.
const minFiles = () => Number(process.env.THRIFTY_MIN_FILES || 400)
// More changed files than this are indexed in the background instead of making the user wait.
const INLINE_FILES = 300

/** Starts the builder, unless one is already at work on this project. */
const background = (root: string) => {
  if (!building(root)) spawn(process.execPath, ['--disable-warning=ExperimentalWarning', fileURLToPath(import.meta.url), 'build', root], { detached: true, stdio: 'ignore' }).unref()
}

const largeRoot = (cwd: string) => { try { const root = projectRoot(cwd); return root && sourceFiles(root).length >= minFiles() ? root : undefined } catch { return undefined } }

interface Input { hook_event_name?: string; cwd?: string; source?: string; model?: unknown; to_model?: unknown; prompt?: unknown }
interface Output { context?: string; user?: string }

const text = (x: unknown) => typeof x === 'string' && x ? x : undefined

/** The user's choice first, then the model. An unknown model gets the standard profile, and the user is told. */
function choose(c: Config, model: string | undefined): { profile: Profile; why: string; unknown: boolean } {
  if (c.profile !== 'auto') return { profile: c.profile, why: 'your choice', unknown: false }
  const p = profileFor(model)
  return p ? { profile: p, why: `model ${model!.slice(0, 60)}`, unknown: false } : { profile: 'standard', why: 'model not given', unknown: true }
}

function start(input: Input, c: Config, cwd: string): Output {
  let model = text(input.model)
  if (!model && input.source !== 'startup') model = rememberedModel()
  if (model) rememberModel(model); else forgetModel()
  const { profile, why, unknown } = choose(c, model)
  const { text: context, parts } = startText(profile, c, cwd)
  const root = !active(c, profile, 'map') || input.source === 'compact' || input.source === 'clear' ? undefined : largeRoot(cwd)
  if (root) background(root)
  log('start', { profile, why, parts, chars: context.length })
  return { context, ...(unknown ? { user: 'thrifty: Claude Code did not say which model runs, so the STANDARD profile is used. On Haiku, choose /thrifty:control small' } : {}) }
}

/** The model changed during the chat: when that changes the profile, send the other rules. */
function modelSwitch(input: Input, c: Config, cwd: string): Output {
  const before = choose(c, rememberedModel()).profile
  const model = text(input.to_model)
  if (model) rememberModel(model)
  const { profile, why } = choose(c, model)
  if (profile === before) return {}
  const { text: context, parts } = startText(profile, { ...c, off: [...c.off, 'memory', 'cheap'] }, cwd)
  log('switch', { profile, why, parts, chars: context.length })
  return context ? { context: `The model changed. These rules replace the working rules given at the start of the chat:\n\n${context}`, user: `thrifty: now using the ${profile.toUpperCase()} profile (${why})` } : {}
}

async function prompt(input: Input, c: Config, cwd: string): Promise<Output> {
  if (!active(c, choose(c, rememberedModel()).profile, 'map')) return {}
  const asked = String(input.prompt ?? '').slice(0, 8000)
  if (/^\s*[/<]/.test(asked)) return {}
  const began = Date.now()
  const root = largeRoot(cwd)
  if (!root) return {}
  try {
    const store = new Store(root)
    if (!(await store.refresh(INLINE_FILES))) { store.close(); background(root); log('map', { why: 'index not ready yet' }); return {} }
    const context = answer(store, asked)
    store.close()
    log('map', { why: context ? 'found code for the request' : 'nothing to show', chars: context.length, ms: Date.now() - began })
    return { context }
  } catch (e) {
    // A damaged index would keep the map silent for ever, so it is thrown away and made again.
    if (/malformed|not a database|corrupt/i.test(String((e as Error)?.message))) { discard(root); background(root) }
    throw e
  }
}

/** Before a request: who works, with which rules, and the state of the project to compare with later. */
function begin(input: Input & { last?: 'cheap' | 'strong' }, c: Config, cwd: string) {
  const model = text(input.model)
  if (!c.enabled || choose(c, model).profile !== 'standard' || !active(c, 'standard', 'cheap')) return {}
  const asked = String(input.prompt ?? '')
  let r = route(asked, input.last), at: Partial<ReturnType<typeof snapshot>> = {}
  if (r.cheap) try { at = snapshot(cwd); if (!at.hasTests) { forget(at.box!); r = { cheap: false, why: 'no tests here to check the work' } } } catch { r = { cheap: false, why: 'not a git project' } }
  log('route', { cheap: r.cheap, why: r.why })
  return { on: true, ...r, ...at, rules: rulesFor(r.cheap, c, cwd), review: r.cheap ? reviewRules() : undefined }
}

async function stdin(): Promise<Input> {
  let s = ''
  for await (const c of process.stdin) s += c
  const d = JSON.parse(s)
  return d && typeof d === 'object' ? d : {}
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2)
  if (cmd === 'control') return console.log(control(args))
  if (cmd === 'index' || cmd === 'ask') {
    const root = projectRoot(cmd === 'index' ? args[0] ?? process.cwd() : process.cwd())
    if (!root) return console.error('thrifty: not inside a git project')
    const store = new Store(root), t = Date.now()
    await store.refresh()
    console.log(cmd === 'ask' ? answer(store, args.join(' ')) || 'nothing found' : `indexed ${store.files.length} files, ${store.size()} definitions, ${Date.now() - t} ms`)
    return store.close()
  }
  if (cmd === 'build') {
    const root = args[0]!
    if (!claim(root)) return
    try { const store = new Store(root); await store.refresh(); store.close() } finally { release(root) }
    return
  }
  const c = config()
  if (cmd === 'begin') return console.log(JSON.stringify(begin(await stdin(), c, process.cwd())))
  if (cmd === 'evidence') { const a = await stdin() as any; return console.log(JSON.stringify(evidence(a.root, a))) }
  if (cmd === 'forget') return forget(args[0] ?? '')
  if (!c.enabled) return
  const input = await stdin(), cwd = text(input.cwd) ?? process.cwd(), event = input.hook_event_name
  let out: Output = {}
  if (event === 'SessionStart') out = start(input, c, cwd)
  else if (event === 'PostModelSwitch') out = modelSwitch(input, c, cwd)
  else if (event === 'UserPromptSubmit') out = await prompt(input, c, cwd)
  // Helpers get lean-output's rules, as its own version did. plan-check never spoke to them: a helper can not ask the user.
  else if (event === 'SubagentStart' && choose(c, rememberedModel()).profile === 'standard') out = { context: startText('standard', { ...c, off: [...c.off, 'memory', 'cheap'] }, cwd).text }
  if (!out.context && !out.user) return
  process.stdout.write(JSON.stringify({ ...(out.user ? { systemMessage: out.user } : {}), ...(out.context ? { hookSpecificOutput: { hookEventName: event, additionalContext: out.context } } : {}) }))
}

main().catch(e => {
  log('error', { message: String(e?.message ?? e).slice(0, 200) })
  if (['index', 'ask', 'control'].includes(process.argv[2]!)) console.error(`thrifty: ${e?.message ?? e}`)
}).finally(() => { process.exitCode = 0 })
