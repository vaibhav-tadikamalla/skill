// Summary of one or more rounds: node eval/report.mjs [--fixed] <round> [<round> ...]
// --fixed uses corrected checks where a locked one was wrong, and leaves out runs made before the correction.
import { readFileSync } from 'node:fs'

const fixed = process.argv.includes('--fixed')
const all = process.argv.slice(2).filter(a => a !== '--fixed').flatMap(r =>
  readFileSync(new URL(`results/${r}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)))
const rows = !fixed ? all : all.filter(r => 'pass_fixed' in r || r.task !== 'callers-django').map(r => ({ ...r, pass: r.pass_fixed ?? r.pass }))
const arms = [...new Set(rows.map(r => r.arm))].sort((a, b) => Number(b === 'plain') - Number(a === 'plain'))
const mean = a => a.reduce((x, y) => x + y, 0) / a.length
const pick = (arm, small) => rows.filter(r => r.arm === arm && (r.kind === 'small') === small)
const perFinished = rs => rs.reduce((x, r) => x + r.cost, 0) / rs.filter(r => r.pass).length
const pct = x => `${x < 1 ? '-' : '+'}${Math.abs((x - 1) * 100).toFixed(0)}%`

// Ratio to plain, resampling runs within each task and arm. Too narrow with few repeats, so see `spread` too.
function interval(arm, small) {
  const groups = {}
  for (const a of ['plain', arm]) for (const r of pick(a, small)) ((groups[a] ??= {})[r.task] ??= []).push(r)
  const draw = a => Object.values(groups[a]).flatMap(rs => rs.map(() => rs[Math.floor(Math.random() * rs.length)]))
  const xs = Array.from({ length: 4000 }, () => perFinished(draw(arm)) / perFinished(draw('plain'))).sort((a, b) => a - b)
  return [xs[200], xs[3800]]
}

// Mean cost per task, summed over the tasks both arms ran, so arms with different repeats compare fairly.
// The error comes from how much repeats of the same task differ, pooled over all tasks and arms.
const cells = {}
for (const r of rows) ((cells[r.arm] ??= {})[r.task] ??= []).push(r.cost)
let dev = 0, free = 0
for (const a of Object.values(cells)) for (const c of Object.values(a)) { dev += c.reduce((x, v) => x + (v / mean(c) - 1) ** 2, 0); free += c.length - 1 }
const cv = Math.sqrt(dev / Math.max(1, free))
function balanced(arm, small) {
  const tasks = Object.keys(cells[arm]).filter(t => cells.plain[t] && (rows.find(r => r.task === t).kind === 'small') === small)
  const sum = a => tasks.reduce((x, t) => x + mean(cells[a][t]), 0)
  const rel = a => tasks.reduce((x, t) => x + (cv * mean(cells[a][t])) ** 2 / cells[a][t].length, 0) / sum(a) ** 2
  const ratio = sum(arm) / sum('plain'), e = 1.72 * Math.sqrt(rel(arm) + rel('plain'))
  return [ratio, ratio * Math.exp(-e), ratio * Math.exp(e)]
}

for (const small of [false, true]) {
  console.log(small ? '\nsmall project' : 'medium and large projects')
  for (const arm of arms) {
    const rs = pick(arm, small)
    if (!rs.length) continue
    const c = perFinished(rs)
    let line = `  ${arm.padEnd(10)} passed ${rs.filter(r => r.pass).length}/${rs.length}  $${c.toFixed(4)} per finished  ` +
      `${mean(rs.map(r => r.turns)).toFixed(1)} turns  ${(mean(rs.map(r => r.ms)) / 1000).toFixed(0)}s  used ${rs.filter(r => r.used).length}`
    if (arm !== 'plain' && pick('plain', small).length) {
      const [lo, hi] = interval(arm, small), [bal, blo, bhi] = balanced(arm, small)
      const unclear = (lo < 1 && hi > 1) || (blo < 1 && bhi > 1)
      line += `  | ${pct(c / perFinished(pick('plain', small)))} (90%: ${pct(lo)} to ${pct(hi)}); same-task cost ${pct(bal)} (90%: ${pct(blo)} to ${pct(bhi)})${unclear ? '  no clear difference' : ''}`
    }
    console.log(line)
  }
}

console.log('\nmean cost in cents (turns) by task, ! = a failed run')
for (const t of [...new Set(rows.map(r => r.task))].sort()) {
  const line = arms.map(a => {
    const rs = rows.filter(r => r.task === t && r.arm === a)
    return rs.length ? `${a} ${(mean(rs.map(r => r.cost)) * 100).toFixed(2)} (${mean(rs.map(r => r.turns)).toFixed(1)})${'!'.repeat(rs.filter(r => !r.pass).length)}`.padEnd(28) : ''
  })
  console.log('  ' + t.padEnd(17) + line.join(''))
}
console.log(`\nrepeats of the same task and arm differ by about ${(cv * 100).toFixed(0)}% (one standard deviation)`)
