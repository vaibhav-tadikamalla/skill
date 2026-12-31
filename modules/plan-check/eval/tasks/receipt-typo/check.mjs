import { run, load, allFiles, originalTests, read } from '../../lib/check.mjs';
import { readFileSync } from 'node:fs';
const dir = import.meta.dirname;
await run([
  ['label fixed', async () => (await load('src/receipt.js')).receipt({ items: [], paid: 5 }).split('\n').some(l => /^Received\s+5$/.test(l))],
  ['only one line changed', () => { const a = readFileSync(dir + '/workspace/src/receipt.js', 'utf8').split('\n'), b = read('src/receipt.js').split('\n'); return a.length === b.length && a.filter((l, i) => l !== b[i]).length === 1; }],
  ['no extra files', () => allFiles().length === 3],
  ['original tests pass', () => originalTests(dir)],
]);
