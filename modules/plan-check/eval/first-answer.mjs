// The exam rows count tokens of the whole chat, with the closing message. This writes the same rows with the tokens of the first part only,
// taken from the logs in runs/ (not committed): results/x-first.jsonl. Then: node ranges.mjs x-first
import { readFileSync, writeFileSync } from 'node:fs';
const rows = ['x1', 'x2'].flatMap(r => readFileSync(`results/${r}.jsonl`, 'utf8').trim().split('\n').map(l => JSON.parse(l)));
for (const r of rows) {
  const lines = readFileSync(`runs/${r.round}/${r.task}.${r.arm}.${r.rep}.jsonl`, 'utf8').split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l));
  const end = lines.findIndex(l => l.type === 'user' && JSON.stringify(l.message?.content ?? '').includes('If you left anything open or offered to do more'));
  if (end < 0) throw new Error(`no closing message in ${r.task}.${r.arm}`);
  const answers = new Map(lines.slice(0, end).filter(l => l.type === 'assistant' && l.message?.usage).map(l => [l.message.id, l.message.usage]));
  const u = k => [...answers.values()].reduce((s, x) => s + (x[k] ?? 0), 0);
  r.tokens = { in: u('input_tokens'), write: u('cache_creation_input_tokens'), read: u('cache_read_input_tokens'), out: u('output_tokens') };
}
writeFileSync('results/x-first.jsonl', rows.map(r => JSON.stringify(r)).join('\n') + '\n');
