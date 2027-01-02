// Six requests in a row in one chat, through the real hook: how much is sent, and is any unchanged code line sent twice?
//   node eval/chat.mjs <path of a django copy> [path to another dist/cli.mjs]
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = process.argv[2], cli = process.argv[3] ?? fileURLToPath(new URL('../dist/cli.mjs', import.meta.url))
const env = { ...process.env, CODE_MAP_DATA: mkdtempSync(join(tmpdir(), 'code-map-chat-')) }
const hook = (cmd, input) => {
  const out = execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', cli, cmd], { env, encoding: 'utf8', input: JSON.stringify({ cwd: dir, session_id: 'six', ...input }) })
  return out ? JSON.parse(out).hookSpecificOutput.additionalContext : ''
}
execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', cli, 'index', dir], { env })
const file = join(dir, 'django/utils/http.py'), was = readFileSync(file, 'utf8')
const edit = () => writeFileSync(file, was.replace('    if epoch_seconds is None', '    epoch_seconds = epoch_seconds or None\n    if epoch_seconds is None').replace('def http_date(epoch_seconds=None):', 'def http_date(epoch_seconds=None, usegmt=True):'))
const steps = [
  ['How does `http_date` work?'],
  ['Who calls `http_date` and with what?'],
  ['Add a second argument to `http_date`.', 'the file was edited before this one', edit],
  ['Does `parse_http_date` accept what `http_date` returns?'],
  ['Write a test for `http_date` and `parse_http_date`.'],
  ['Where are `http_date`, `parse_http_date` and `quote_etag` used?'],
]
let total = 0, repeats = 0
const shown = new Set()
try {
  hook('start', { source: 'startup' })
  steps.forEach(([prompt, note, act], i) => {
    act?.()
    const text = hook('prompt', { prompt })
    // A code line counts with its file, without its number: lines may move.
    let path = ''
    for (const l of text.split('\n')) {
      path = /\bat (\S+?):\d+/.exec(l)?.[1] ?? /^ {4}([\w./-]+\.\w+)/.exec(l)?.[1] ?? path
      const m = /^\d+\t(.*\S.{12,})$/.exec(l)
      if (!m) continue
      const k = path + '\0' + m[1]
      if (shown.has(k)) { repeats++; if (process.env.SHOW) console.log('   again:', path, m[1]) }
      shown.add(k)
    }
    total += text.length
    console.log(`${i + 1}. ${String(text.length).padStart(5)} characters  ${prompt}${note ? `  (${note})` : ''}`)
    if (process.env.SHOW) console.log(text)
  })
  const before = hook('prompt', { prompt: steps[0][0] }).length
  hook('start', { source: 'compact' })
  const after = hook('prompt', { prompt: steps[0][0] }).length
  console.log(`total ${total} characters, code lines sent twice: ${repeats}; the first question again: ${before}, and after the chat was summarised: ${after}`)
} finally { writeFileSync(file, was) }
