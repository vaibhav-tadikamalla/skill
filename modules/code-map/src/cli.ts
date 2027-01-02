// Entry point for the hooks. Whatever goes wrong, it prints nothing and exits 0, so Claude carries on as usual.
import { spawn } from 'node:child_process'
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEdit } from './edit.ts'
import { answer, usesOf } from './lookup.ts'
import { Seen } from './session.ts'
import { dataDir, projectRoot, sourceFiles, Store } from './store.ts'

// Below this many source files plain search is cheaper.
const MIN_FILES = Number(process.env.CODE_MAP_MIN_FILES || 400)
// More changed files than this are indexed in the background instead of making the user wait.
const INLINE_FILES = 300

// Said once per session, not in small projects. The map saves little without it: see docs/ITERATIONS.md, round 3.
const HINT = `Notes on cost in this environment: every step sends the whole conversation again, so a few larger steps cost less than many small ones.
- One search pattern can look for several names at once, and several files or line ranges can be read in the same step.
- When the same mechanical edit is needed in many files, one script (sed, perl or python) followed by one look at \`git diff\` replaces reading and editing each file.
- Search results and files already shown above are still valid and do not need a second look.
- Tests: run only those of the code you changed, once, after formatting. Keep the output in a new file: \`T=$(mktemp); cmd > $T 2>&1; tail -5 $T; echo $T\`. To see more, search that file instead of running the tests again.
- Who uses a function, class or constant: \`node "${fileURLToPath(import.meta.url)}" uses NAME [NAME...]\` lists every caller. Useful once the cause of a bug is known: the fix may be needed in other callers or copies too.`

const log = (event: string, data: Record<string, unknown> = {}) => {
  try {
    mkdirSync(dataDir(), { recursive: true, mode: 0o700 })
    appendFileSync(join(dataDir(), 'log.jsonl'), JSON.stringify({ t: new Date().toISOString(), event, ...data }) + '\n')
  } catch { /* the log is optional */ }
}

const background = (root: string) =>
  spawn(process.execPath, ['--disable-warning=ExperimentalWarning', fileURLToPath(import.meta.url), 'index', root], { detached: true, stdio: 'ignore' }).unref()

async function stdin(): Promise<any> {
  let s = ''
  for await (const c of process.stdin) s += c
  return JSON.parse(s)
}

async function main() {
  const [cmd, arg] = process.argv.slice(2)
  if (process.env.CODE_MAP === 'off') return
  const started = Date.now()
  if (cmd === 'index' || cmd === 'ask' || cmd === 'uses') {
    const root = projectRoot(cmd === 'index' ? arg ?? process.cwd() : process.cwd())
    if (!root) return console.error('code-map: not inside a git project')
    const store = new Store(root)
    await store.refresh()
    if (cmd === 'uses') {
      const names = process.argv.slice(3)
      console.log(usesOf(store, names.filter(n => !/[/\\]/.test(n)), names.filter(n => /[/\\]/.test(n))) || 'no definition with this name; try a text search')
    } else if (cmd === 'ask') console.log(answer(store, process.argv.slice(3).join(' ')) || 'nothing found')
    else console.log(`indexed ${store.files.length} files, ${store.size()} definitions, ${Date.now() - started} ms`)
    return store.close()
  }
  const input = await stdin()
  const root = projectRoot(input.cwd ?? process.cwd())
  if (!root || sourceFiles(root).length < MIN_FILES) return log('off', { cmd, root })
  const seen = new Seen(typeof input.session_id === 'string' ? input.session_id : undefined)
  if (cmd === 'start') {
    // After these the earlier text is gone from the chat.
    if (input.source !== 'resume') seen.clear()
    if (input.source !== 'compact' && input.source !== 'clear') background(root)
    return process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: HINT } }))
  }
  if (cmd === 'edit') {
    const store = new Store(root)
    // Never wait for a large index here.
    if (!(await store.refresh(20))) return log('not ready', { root, cmd })
    const text = afterEdit(store, input.tool_input ?? {}, seen)
    store.close()
    seen.save()
    log('edit', { root, chars: text.length, ms: Date.now() - started })
    if (text) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: text } }))
    return
  }
  if (cmd !== 'prompt') return
  const prompt = String(input.prompt ?? '').slice(0, 8000)
  if (/^\s*[/<]/.test(prompt)) return
  const store = new Store(root)
  if (!(await store.refresh(INLINE_FILES))) { background(root); return log('not ready', { root }) }
  const text = answer(store, prompt, seen)
  store.close()
  seen.save()
  log('prompt', { root, chars: text.length, ms: Date.now() - started })
  if (text) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: text } }))
}

main().catch(e => { log('error', { message: String(e?.message ?? e).slice(0, 300) }); if (['index', 'ask', 'uses'].includes(process.argv[2]!)) console.error(`code-map: ${e?.message ?? e}`) })
  .finally(() => { process.exitCode = 0 })
