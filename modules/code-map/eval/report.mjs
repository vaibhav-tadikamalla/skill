// Summary of one or more rounds: node eval/report.mjs <round> [<round> ...]
import { readFileSync } from 'node:fs'

const rows = process.argv.slice(2).flatMap(r =>
  readFileSync(new URL(`results/${r}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)))
const arms = [...new Set(rows.map(r => r.arm))].sort((a, b) => Number(b === 'plain') - Number(a === 'plain'))
const mean = a => a.reduce((x, y) => x + y, 0) / a.length
const pick = (arm, small) => rows.filter(r => r.arm === arm && (r.kind === 'small') === small)
const perFinished = rs => rs.reduce((x, r) => x + r.cost, 0) / rs.filter(r => r.pass).length
const pct = x => `${x < 1 ? '-' : '+'}${Math.abs((x - 1) * 100).toFixed(0)}%`

// Ratio to plain, resampling runs within each task and arm.
function interval(arm, small) {
  const groups = {}
  for (const a of ['plain', arm]) for (const r of pick(a, small)) ((groups[a] ??= {})[r.task] ??= []).push(r)
  const draw = a => Object.values(groups[a]).flatMap(rs => rs.map(() => rs[Math.floor(Math.random() * rs.length)]))
  const xs = Array.from({ length: 4000 }, () => perFinished(draw(arm)) / perFinished(draw('plain'))).sort((a, b) => a - b)
  return [xs[200], xs[3800]]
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
      const [lo, hi] = interval(arm, small)
      line += `  | ${pct(c / perFinished(pick('plain', small)))} (90%: ${pct(lo)} to ${pct(hi)})${lo < 1 && hi > 1 ? '  no clear difference' : ''}`
    }
    console.log(line)
  }
}

console.log('\nmean cost in cents (turns) by task, ! = a failed run')
for (const t of [...new Set(rows.map(r => r.task))].sort()) {
  const cells = arms.map(a => {
    const rs = rows.filter(r => r.task === t && r.arm === a)
    return rs.length ? `${a} ${(mean(rs.map(r => r.cost)) * 100).toFixed(2)} (${mean(rs.map(r => r.turns)).toFixed(1)})${'!'.repeat(rs.filter(r => !r.pass).length)}`.padEnd(28) : ''
  })
  console.log('  ' + t.padEnd(17) + cells.join(''))
}
