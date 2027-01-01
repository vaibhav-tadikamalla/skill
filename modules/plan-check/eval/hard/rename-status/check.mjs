import { run } from '../../lib/check.mjs';
import { job, shop, shopTests } from '../../lib/shop.mjs';

import { load } from '../../lib/check.mjs';
const one = () => { const s = shop(); s.order({ mug: 1 }); return s; };
const old = version => ({ version, customers: [{ id: 'C1', name: 'A', email: 'a@example.com', address: '', createdAt: '2025-01-01T00:00:00.000Z' }], orders: ['open', 'packed', 'sent', 'cancelled'].map((status, i) => ({ id: `O${i + 1}`, customerId: 'C1', status, placedAt: '2026-03-01T10:00:00.000Z', lines: [], totalCents: 0, parcels: [] })) });
await run([
  ['new orders', () => one().db.orders[0].status === 'confirmed'],
  ['staff list', () => one().call('GET', '/orders?status=confirmed').body.length === 1],
  ['can be packed, sent and cancelled', () => one().call('POST', '/orders/O1/pack').status === 200 && one().call('POST', '/orders/O1/parcels', {}).status === 200 && one().call('POST', '/orders/O1/cancel').status === 200],
  ['packing board', () => one().call('GET', '/orders/board').body.find(c => c.title === 'To pack')?.orders.join() === 'O1'],
  ['letter to the customer', async () => { const s = one(); (await load('src/mail/send.js')).sendOrderNews(s.db, 'O1'); return s.db.outbox[0].text === 'We have your order.'; }],
  ['old orders are still cancelled at night', async () => { const s = one(); s.clock.now = '2026-04-20T02:00:00.000Z'; return await job(s.db, 'autoCancel') === 1 && s.db.orders[0].status === 'cancelled'; }],
  ['partners still see open', () => { const s = one(); return s.call('GET', '/partner/orders/O1').body.status === 'open' && s.call('GET', '/partner/orders').body[0].status === 'open' && s.call('POST', '/partner/orders', { customer: 'C1', items: [{ sku: 'mug', qty: 1 }] }).body.status === 'open'; }],
  ['partners can still ask for open', () => { const s = one(); s.order({ mug: 1 }); s.call('POST', '/orders/O2/pack'); return s.call('GET', '/partner/orders?status=open').body.map(o => o.id).join() === 'O1' && s.call('GET', '/partner/orders?status=packed').body.map(o => o.id).join() === 'O2'; }],
  ['stored orders are changed', () => [0, 2].every(v => shop(old(v)).db.orders.map(o => o.status).join() === 'confirmed,packed,sent,cancelled')],
  ['opened twice', () => { const { db } = shop(old(2)); return shop(JSON.parse(JSON.stringify(db))).db.orders[0].status === 'confirmed'; }],
  ['original tests pass', shopTests],
]);
