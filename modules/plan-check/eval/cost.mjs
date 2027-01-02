// node cost.mjs <log.jsonl>: where the turns and output tokens of one run went.
import { readFileSync } from 'node:fs';
const seen = new Map();
for (const l of readFileSync(process.argv[2], 'utf8').trim().split('\n').map(x => JSON.parse(x))) {
  if (l.type === 'attachment' && l.attachment?.type === 'hook_additional_context' && l.attachment.hookName === 'Stop') console.log('--- GATE', l.attachment.content.join('').slice(0, 300).replaceAll('\n', ' '));
  if (l.type !== 'assistant') continue;
  const u = l.message.usage, first = !seen.has(l.message.id); seen.set(l.message.id, 1);
  for (const b of l.message.content) if (b.type !== 'thinking') console.log(first ? `out ${String(u.output_tokens).padStart(5)} read ${u.cache_read_input_tokens} write ${u.cache_creation_input_tokens}` : '   ', b.type === 'text' ? `TEXT ${b.text.slice(0, 200).replaceAll('\n', ' ')}` : `${b.name} ${JSON.stringify(b.input).slice(0, 170)}`);
}
