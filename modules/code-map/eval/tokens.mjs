// Cost, tokens and time per side, with 90% ranges: node eval/tokens.mjs <round>[,<round>] [--tasks a,b] [--base plain]
import { existsSync, readFileSync } from 'node:fs'

const args = process.argv.slice(2), opt = n => { const i = args.indexOf('--' + n); return i < 0 ? undefined : args[i + 1] }
const load = f => existsSync(new URL(f, import.meta.url)) ? readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : []
const only = opt('tasks')?.split(','), base = opt('base') ?? 'plain'
const rows = args[0].split(',').flatMap(r => { const a = load(`results/${r}.jsonl`); return a.length ? a : load(`work/${r}.jsonl`) }).filter(r => !only || only.includes(r.task))
  // A run stopped by the time limit has no bill; its tokens are counted from the log at the prices of docs/RESULT.md.
  .map(r => ({ ...r, pass: r.pass_fixed ?? r.pass, cost: r.cost ?? (r.input * 0.1 + r.cache_write * 0.2 + r.cache_read * 0.01 + r.output * 0.5) / 1e6 }))
const arms = [...new Set(rows.map(r => r.arm))].sort((a, b) => Number(b === base) - Number(a === base) || a.localeCompare(b))
const tasks = [...new Set(rows.map(r => r.task))].sort()
const mean = a => a.reduce((x, y) => x + y, 0) / a.length
const cell = (a, t) => rows.filter(r => r.arm === a && r.task === t)
// Every task counts the same, however many runs it had.
const MEASURES = { 'cost $': r => r.cost, 'input tok': r => r.input, 'new cached tok': r => r.cache_write, 'read from cache': r => r.cache_read, 'output tok': r => r.output, seconds: r => r.ms / 1000 }
const stat = (a, f, draw = x => x) => mean(tasks.filter(t => cell(a, t).length).map(t => mean(draw(cell(a, t)).map(f))))
const again = rs => rs.map(() => rs[Math.floor(Math.random() * rs.length)])
const range = f => { const xs = Array.from({ length: 2000 }, f).sort((a, b) => a - b); return [xs[100], xs[1900]] }
const show = x => x < 1 ? x.toFixed(4) : x < 1000 ? x.toFixed(0) : Math.round(x).toLocaleString('en')
const pct = x => `${x < 1 ? '-' : '+'}${Math.abs((x - 1) * 100).toFixed(0)}%`

for (const a of arms) {
  const rs = rows.filter(r => r.arm === a), won = rs.filter(r => r.pass).length
  console.log(`\n${a}: passed ${won} of ${rs.length}, $${(rs.reduce((x, r) => x + r.cost, 0) / won).toFixed(4)} per passed run`)
  for (const [name, f] of Object.entries(MEASURES)) {
    const [lo, hi] = range(() => stat(a, f, again))
    let line = `  ${name.padEnd(16)} ${show(stat(a, f)).padStart(9)}  (${show(lo)} to ${show(hi)})`
    if (a !== base && tasks.every(t => cell(a, t).length && cell(base, t).length)) {
      const [l, h] = range(() => stat(a, f, again) / stat(base, f, again))
      line = `${line.padEnd(52)} ${pct(stat(a, f) / stat(base, f))} against ${base} (${pct(l)} to ${pct(h)})${l < 1 && h > 1 ? ', no clear difference' : ''}`
    }
    console.log(line)
  }
}
console.log('\n' + 'mean cents / seconds / passed'.padEnd(24) + arms.map(a => a.padEnd(22)).join(''))
for (const t of tasks) console.log(t.padEnd(24) + arms.map(a => { const c = cell(a, t); return (c.length ? `${(mean(c.map(r => r.cost)) * 100).toFixed(2)} / ${(mean(c.map(r => r.ms)) / 1000).toFixed(0)} / ${c.filter(r => r.pass).length} of ${c.length}` : '').padEnd(22) }).join(''))
