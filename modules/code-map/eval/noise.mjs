// How often the edit alert speaks for an ordinary edit: changes one line in random functions. node eval/noise.mjs <project copy> [count]
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = process.argv[2], N = Number(process.argv[3] ?? 60), cli = fileURLToPath(new URL('../dist/cli.mjs', import.meta.url))
const env = { ...process.env, CODE_MAP_DATA: mkdtempSync(join(tmpdir(), 'code-map-noise-')) }, flag = '--disable-warning=ExperimentalWarning'
execFileSync(process.execPath, [flag, cli, 'index', dir], { env })
// The same "random" choice every time.
let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n
const files = execFileSync('git', ['ls-files', '*.py', '*.ts'], { cwd: dir, encoding: 'utf8' }).trim().split('\n').filter(f => !/test|spec|migrations|conf\/locale|\.d\.ts/.test(f))
let done = 0, spoke = 0, size = 0, ms = []
while (done < N) {
  const f = files[rnd(files.length)], was = readFileSync(join(dir, f), 'utf8'), lines = was.split('\n')
  const good = lines.map((l, i) => i).filter(i => /^\s{4,}\w+.*[=(]/.test(lines[i]) && lines[i].length > 20 && was.split(lines[i]).length === 2)
  if (good.length < 3) continue
  const old = lines[good[rnd(good.length)]], now = old.replace(/(\w+)(\W*)$/, '$1_changed$2')
  writeFileSync(join(dir, f), was.replace(old, () => now))
  const t = Date.now()
  const r = spawnSync(process.execPath, [flag, cli, 'edit'], { env, encoding: 'utf8', input: JSON.stringify({ cwd: dir, session_id: String(done), tool_input: { file_path: join(dir, f), old_string: old, new_string: now } }) })
  ms.push(Date.now() - t); writeFileSync(join(dir, f), was); done++
  const text = r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.additionalContext : ''
  if (text) { spoke++; size += text.length; if (process.env.SHOW) console.log(`\n${f}: ${old.trim()}\n${text}`) }
}
console.log(`${dir.split('/').at(-1)}: spoke after ${spoke} of ${N} edits, ${spoke ? Math.round(size / spoke) : 0} characters each, middle time ${ms.sort((a, b) => a - b)[N >> 1]} ms, slowest ${ms.at(-1)} ms`)
