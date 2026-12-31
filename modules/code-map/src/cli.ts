// Entry point for the hooks. Whatever goes wrong, it prints nothing and exits 0, so Claude carries on as usual.
import { spawn } from 'node:child_process'
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { answer } from './lookup.ts'
import { dataDir, projectRoot, sourceFiles, Store } from './store.ts'

// Below this many source files plain search is cheaper.
const MIN_FILES = Number(process.env.CODE_MAP_MIN_FILES || 60)
// More changed files than this are indexed in the background instead of making the user wait.
const INLINE_FILES = 300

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
  if (cmd === 'index' || cmd === 'ask') {
    const root = projectRoot(cmd === 'index' ? arg ?? process.cwd() : process.cwd())
    if (!root) return console.error('code-map: not inside a git project')
    const store = new Store(root)
    await store.refresh()
    if (cmd === 'ask') console.log(answer(store, process.argv.slice(3).join(' ')) || 'nothing found')
    else console.log(`indexed ${store.files.length} files, ${store.size()} definitions, ${Date.now() - started} ms`)
    return store.close()
  }
  const input = await stdin()
  const root = projectRoot(input.cwd ?? process.cwd())
  if (!root || sourceFiles(root).length < MIN_FILES) return log('off', { cmd, root })
  if (cmd === 'start') return background(root)
  if (cmd !== 'prompt') return
  const prompt = String(input.prompt ?? '').slice(0, 8000)
  if (/^\s*[/<]/.test(prompt)) return
  const store = new Store(root)
  if (!(await store.refresh(INLINE_FILES))) { background(root); return log('not ready', { root }) }
  const text = answer(store, prompt)
  store.close()
  log('prompt', { root, chars: text.length, ms: Date.now() - started })
  if (text) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: text } }))
}

main().catch(e => { log('error', { message: String(e?.message ?? e).slice(0, 300) }); if (process.argv[2] === 'index' || process.argv[2] === 'ask') console.error(`code-map: ${e?.message ?? e}`) })
  .finally(() => { process.exitCode = 0 })
