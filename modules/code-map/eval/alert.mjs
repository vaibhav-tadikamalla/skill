// What the edit alert says when only the first place of a planted fault is repaired: node eval/alert.mjs <project copy> <task>
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { plant } from './plant.mjs'

const [dir, task, set = 'dev'] = process.argv.slice(2), cli = fileURLToPath(new URL('../dist/cli.mjs', import.meta.url))
const env = { ...process.env, CODE_MAP_DATA: mkdtempSync(join(tmpdir(), 'code-map-alert-')) }
const { edits } = await import(`./${set}/${task}/plant.mjs`)
execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', cli, 'index', dir], { env })
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2100)
execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', cli, 'index', dir], { env })
for (const [i, [file, good, bad]] of edits.entries()) {
  plant(dir, { edits: [edits[i]] }, true)
  const t = Date.now()
  // Claude sends a piece of the file; the lines both texts share at the start and end are left out here.
  const a = bad.split('\n'), b = good.split('\n')
  while (a.length > 1 && b.length > 1 && a[0] === b[0]) { a.shift(); b.shift() }
  const out = execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', cli, 'edit'], { env, encoding: 'utf8', input: JSON.stringify({ cwd: dir, session_id: task, tool_name: 'Edit', tool_input: { file_path: join(dir, file), old_string: a.join('\n'), new_string: b.join('\n') } }) })
  console.log(`${i + 1}. ${file} repaired (${Date.now() - t} ms)\n${out ? JSON.parse(out).hookSpecificOutput.additionalContext : '   (nothing said)'}`)
}
plant(dir, { edits })
