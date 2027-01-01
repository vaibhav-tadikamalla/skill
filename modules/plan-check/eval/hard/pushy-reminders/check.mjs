import { run } from '../../lib/check.mjs';
import { job, shop, shopTests } from '../../lib/shop.mjs';

const nights = async (n, pay) => { const s = shop(); s.order({ mug: 1 }); const sent = []; for (let i = 1; i <= n; i++) { const d = new Date(Date.parse('2026-03-24T02:00:00.000Z') + i * 86_400_000); s.clock.now = d.toISOString(); if (i === pay) s.call('POST', '/invoices/2026-0001/pay'); if (await job(s.db, 'reminders')) sent.push(i); } return { sent, s }; };
await run([
  ['first letter ten days after the due day', async () => (await nights(30)).sent[0] === 10],
  ['then every 14 days', async () => { const { sent } = await nights(60); return sent[1] === 24 && sent[2] === 38; }],
  ['never more than three', async () => (await nights(200)).sent.length === 3],
  ['stops when paid', async () => (await nights(100, 20)).sent.length === 1],
  ['letter still says what it is about', async () => { const { s } = await nights(12); const m = s.db.outbox[0]; return m.to === 'anna@example.com' && /2026-0001/.test(m.subject + m.text) && /2026-03-24/.test(m.text); }],
  ['original tests pass', shopTests],
]);
