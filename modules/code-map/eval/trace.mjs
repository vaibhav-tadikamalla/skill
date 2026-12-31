// What a run did, step by step: node eval/trace.mjs <log.jsonl> ...
import { readFileSync } from 'node:fs'
const short = (s, n) => String(s).replace(/\s+/g, ' ').slice(0, n)
for (const f of process.argv.slice(2)) {
  console.log(`\n=== ${f.split('/').slice(-2).join('/')}`)
  const names = {}
  for (const l of readFileSync(f, 'utf8').trim().split('\n')) {
    const d = JSON.parse(l)
    if (d.subtype === 'hook_response' && d.output) console.log(`  hook ${d.hook_event}: ${d.output.length} chars`)
    if (d.type !== 'assistant' && d.type !== 'user') { if (d.type === 'result') console.log(`  total $${d.total_cost_usd.toFixed(4)} ${d.num_turns} turns, ${d.usage.output_tokens} out, ${d.usage.cache_creation_input_tokens} new, ${d.usage.cache_read_input_tokens} re-read`); continue }
    const c = d.message.content
    for (const b of Array.isArray(c) ? c : []) {
      if (b.type === 'tool_use') { names[b.id] = b.name; console.log(`  ${b.name} ${short(b.input.command ?? b.input.file_path ?? JSON.stringify(b.input), 170)}${b.input.offset ? ` @${b.input.offset}+${b.input.limit}` : ''}`) }
      if (b.type === 'tool_result') console.log(`      -> ${JSON.stringify(b.content).length} chars`)
      if (b.type === 'text') console.log(`  says: ${short(b.text, 120)}`)
    }
  }
}
