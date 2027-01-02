// Does every code line the map shows match the file on disk? node eval/exact.mjs <project folder> [how many names]
// Asks about many real names through the built command and compares each numbered line with the file.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [dir, count = '40'] = process.argv.slice(2)
const cli = fileURLToPath(new URL('../dist/cli.mjs', import.meta.url))
const words = execFileSync('git', ['grep', '-hoE', '(function|def|class) [A-Za-z_]{6,}', '--', '*.py', '*.ts', '*.tsx'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).trim().split('\n').map(l => l.split(' ')[1])
const names = [...new Set(words)].sort().filter((_, i, a) => i % Math.max(1, Math.floor(a.length / Number(count))) === 0).slice(0, Number(count))
let lines = 0, bad = 0, shortened = 0
for (const n of names) {
  const text = execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', cli, 'ask', `change \`${n}\``], { cwd: dir, encoding: 'utf8' })
  let file
  for (const row of text.split('\n')) {
    file = / at (\S+?):\d+(-\d+)?(:|$)/.exec(row)?.[1] ?? /^ {4}(\S+\.\w+)(?:: \d.*)?$/.exec(row)?.[1] ?? file
    const m = /^(\d+)\t(.*)$/s.exec(row)
    if (!m) continue
    lines++
    const real = readFileSync(join(dir, file), 'utf8').split('\n')[Number(m[1]) - 1]
    if (m[2] === real) continue
    if (m[2].endsWith('…') && real?.startsWith(m[2].slice(0, -1))) { shortened++; continue }
    bad++; console.log(`DIFFERENT ${n} ${file}:${m[1]} shown ${JSON.stringify(m[2])} disk ${JSON.stringify(real)}`)
  }
}
console.log(`${names.length} names, ${lines} code lines shown, ${bad} different from disk, ${shortened} shortened and marked with …`)
