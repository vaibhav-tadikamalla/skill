// node docs-read.mjs <round>...: did each run see the text of the project's .md files (from tool results), and did it pass?
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const t = {};
for (const r of process.argv.slice(2)) for (const x of readFileSync(`results/${r}.jsonl`, 'utf8').trim().split('\n').map(l => JSON.parse(l))) {
  if (x.error) continue;
  const f = `runs/${r}/${x.task}.${x.arm}.${x.rep}.jsonl`, ws = `tasks/${x.task}/workspace`;
  if (!existsSync(f)) continue;
  const docs = readdirSync(ws, { recursive: true }).filter(d => /\.md$/i.test(d) && !/node_modules/.test(d));
  if (!docs.length) continue;
  const log = readFileSync(f, 'utf8').split('\n').filter(l => l.includes('"tool_result"')).join('\n');
  const seen = docs.every(d => { const line = readFileSync(`${ws}/${d}`, 'utf8').split('\n').sort((a, b) => b.length - a.length)[0]; return log.includes(JSON.stringify(line).slice(1, -1)) || log.includes(JSON.stringify(JSON.stringify(line).slice(1, -1)).slice(1, -1)); });
  const k = `${x.task} ${x.arm} ${seen ? 'all docs seen' : 'docs missed'}`; (t[k] ??= [0, 0])[1]++; if (x.pass) t[k][0]++;
}
for (const k of Object.keys(t).sort()) console.log(k.padEnd(48), `${t[k][0]}/${t[k][1]} finished`);
