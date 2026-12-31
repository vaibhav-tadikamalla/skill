// node spend.mjs <log.jsonl>...: cost per part of a run (Haiku 5.5 prices worked out from total_cost_usd: in 0.1, cache write 0.2, cache read 0.01, out 0.5 USD per million).
import { readFileSync } from 'node:fs';
for (const f of process.argv.slice(2)) {
  const m = new Map(); let edited = false, checks = 0, webs = 0;
  for (const l of readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x))) if (l.type === 'assistant' && l.message.usage) {
    const e = m.get(l.message.id) ?? { u: l.message.usage, b: [] }; e.u = l.message.usage; e.b.push(...l.message.content); m.set(l.message.id, e);
  }
  const $ = u => (u.input_tokens * .1 + u.cache_creation_input_tokens * .2 + u.cache_read_input_tokens * .01 + u.output_tokens * .5) / 1e6;
  const part = { look: 0, edit: 0, prove: 0, answer: 0 }, out = { ...part };
  for (const { u, b } of m.values()) {
    const t = b.filter(x => x.type === 'tool_use'), ed = t.some(x => /Edit|Write/.test(x.name)); if (ed) edited = true;
    const k = !t.length ? 'answer' : ed ? 'edit' : edited ? 'prove' : 'look'; part[k] += $(u); out[k] += u.output_tokens;
    if (k === 'prove') checks++; webs += t.filter(x => /webcheck\.js/.test(x.input?.command ?? '')).length;
  }
  console.log(f.split('/').slice(-2).join('/').padEnd(38), Object.entries(part).map(([k, v]) => `${k} ${(v * 1000).toFixed(1)}m$/${out[k]}`).join('  '), `| proving steps ${checks}, webcheck ${webs}`);
}
