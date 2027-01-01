import { run } from '../../lib/check.mjs';
import { job, shop, shopTests } from '../../lib/shop.mjs';

const ready = () => { const s = shop(); s.order({ mug: 1 }); s.call('POST', '/orders/O1/parcels', {}); s.call('POST', '/invoices/2026-0001/pay'); s.clock.now = '2026-05-05T10:00:00.000Z'; return s; };
const gone = () => { const s = ready(), r = s.call('DELETE', '/customers/C1'); if (r.status !== 200) throw new Error(`answer ${r.status} ${r.error}`); return s; };
await run([
  ['record stays, with the time', () => { const { db } = gone(); const c = db.customers.find(x => x.id === 'C1'); return c?.deletedAt === '2026-05-05T10:00:00.000Z'; }],
  ['personal data is gone, invoice copy stays', () => { const { db } = gone(); return !/Weber|anna@|Hauptstr/.test(JSON.stringify([db.customers, db.audit])) && db.invoices[0].name === 'Anna Weber' && db.invoices[0].address === 'Hauptstr. 1, Berlin'; }],
  ['not with an unpaid invoice', () => { const s = shop(); s.order({ mug: 1 }); s.call('POST', '/orders/O1/parcels', {}); return s.call('DELETE', '/customers/C1').error === 'CUSTOMER_BUSY' && s.db.customers[0].name === 'Anna Weber'; }],
  ['not with an order that is not sent', () => { const s = shop(); s.order({ mug: 1 }); s.call('POST', '/invoices/2026-0001/pay'); const a = s.call('DELETE', '/customers/C1').error; s.call('POST', '/orders/O1/pack'); return a === 'CUSTOMER_BUSY' && s.call('DELETE', '/customers/C1').error === 'CUSTOMER_BUSY'; }],
  ['not found afterwards', () => { const s = gone(); return [s.call('GET', '/customers/C1'), s.call('PATCH', '/customers/C1', { name: 'X' }), s.call('GET', '/customers/C1/data'), s.call('DELETE', '/customers/C1')].every(r => r.status === 404); }],
  ['not in the list', () => { const s = gone(); return s.call('GET', '/customers').body.map(c => c.id).join() === 'C2'; }],
  ['not in the exports', () => { const s = gone(); return !/C1/.test(s.call('GET', '/exports/customers').body) && s.call('GET', '/exports/newsletter').body === 'name;email\r\nBen Ozan;ben@example.com\r\n'; }],
  ['no new orders', () => { const s = gone(), before = JSON.stringify(s.db.products); return s.order({ mug: 1 }).status === 404 && s.call('POST', '/partner/orders', { customer: 'C1', items: [{ sku: 'mug', qty: 1 }] }).status === 404 && JSON.stringify(s.db.products) === before; }],
  ['e-mail can be used again', () => { const s = gone(); return s.call('POST', '/customers', { name: 'Anna', email: 'anna@example.com' }).status === 200; }],
  ['in the audit log', () => gone().db.audit.some(a => a.action === 'customer.deleted' && a.id === 'C1')],
  ['reports of the past stay', () => gone().call('GET', '/reports/monthly/2026-03').body.turnoverCents === 1880],
  ['original tests pass', shopTests],
]);
