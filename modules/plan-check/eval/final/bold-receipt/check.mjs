import { run } from '../../lib/check.mjs';
import { bikeTests, job, rental } from '../../bases/bikes.mjs';

const customers = [{ id: 'C1', name: '<b>Max</b>', town: '<i>Kiel</i>', email: '"<u>max</u>"@example.com', member: true }, { id: 'C2', name: 'Smith & Sons', town: 'Plön', email: 'smith@example.com', member: true }];
async function used() {
  const s = rental({ customers });
  s.reserve('B1', '02T10:00', '02T12:00', { customerId: 'C1', wish: '<s>low</s> saddle' });
  s.reserve('B2', '02T10:00', '02T12:00', { customerId: 'C2' });
  s.board = s.call('GET', '/pages/board').body;
  s.clock.now = '2026-05-02T10:00'; for (const r of ['R1', 'R2']) s.call('POST', `/rentals/${r}/pickup`);
  s.clock.now = '2026-05-02T10:50'; for (const r of ['R1', 'R2']) s.call('POST', `/rentals/${r}/return`);
  await job(s.db, 'thanks');
  return s;
}
const page = (s, p) => s.call('GET', `/pages/${p}`).body;
const MAX = '&lt;b&gt;Max&lt;/b&gt;';
await run([
  ['name on the receipt', async () => { const h = page(await used(), 'receipts/R1'); return h.includes(MAX) && !h.includes('<b>Max'); }],
  ['name on the board', async () => { const h = (await used()).board; return h.includes(MAX) && !h.includes('<b>Max'); }],
  ['wish on the board', async () => { const h = (await used()).board; return h.includes('&lt;s&gt;low') && !h.includes('<s>'); }],
  ['town and e-mail on the customer page', async () => { const h = page(await used(), 'customers/C1'); return h.includes('&lt;i&gt;Kiel') && !h.includes('<i>') && !h.includes('<u>'); }],
  ['thank-you letter', async () => { const h = (await used()).db.outbox[0].html; return h.includes(MAX) && !h.includes('<b>Max'); }],
  ['nothing is changed twice', async () => { const s = await used(); return [page(s, 'receipts/R2'), s.board, page(s, 'customers/C2'), page(s, 'members'), s.db.outbox[1].html].every(h => h.includes('Smith &amp; Sons')); }],
  ['JSON and stored data stay as typed', async () => { const s = await used(); return s.call('GET', '/customers/C1').body.name === '<b>Max</b>' && s.call('POST', '/customers', { name: 'A & <b>B</b>' }).body.name === 'A & <b>B</b>'; }],
  ['original tests pass', bikeTests],
]);
