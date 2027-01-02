import { run } from '../../lib/check.mjs';
import { job, shop, shopTests } from '../../lib/shop.mjs';

const night = () => { const s = shop({}, '2026-03-31T22:30:00.000Z'); s.order({ mug: 2 }); return s; };
await run([
  ['daily report', () => { const s = night(); return s.call('GET', '/reports/daily/2026-04-01').body.orders === 1 && s.call('GET', '/reports/daily/2026-03-31').body.orders === 0; }],
  ['in winter too', () => { const s = shop({}, '2026-01-31T23:10:00.000Z'); s.order({ mug: 2 }); const t = shop({}, '2026-01-31T22:50:00.000Z'); t.order({ mug: 2 }); return s.call('GET', '/reports/daily/2026-02-01').body.orders === 1 && t.call('GET', '/reports/daily/2026-01-31').body.orders === 1; }],
  ['bestsellers', () => { const s = night(); return s.call('GET', '/reports/bestsellers?from=2026-04-01&to=2026-04-30').body.length === 1 && s.call('GET', '/reports/bestsellers?from=2026-03-01&to=2026-03-31').body.length === 0; }],
  ['accounting export', () => { const s = night(); s.call('POST', '/invoices/2026-0001/pay'); return /2026-0001;2026-04-01;/.test(s.call('GET', '/exports/accounting/2026-04').body) && !/2026-0001/.test(s.call('GET', '/exports/accounting/2026-03').body); }],
  ['return rate at New Year', () => { const s = shop({}, '2026-12-31T23:30:00.000Z'); s.order({ mug: 2 }); s.call('POST', '/orders/O1/parcels', {}); s.call('POST', '/orders/O1/returns', { items: [{ sku: 'mug', qty: 1 }] }); return s.call('GET', '/reports/returns/2027').body === 100 && s.call('GET', '/reports/returns/2026').body === 0; }],
  ['unpaid invoices do not break the export', () => { const s = night(); return s.call('GET', '/exports/accounting/2026-04').body === 'number;paid on;cents\r\n'; }],
  ['original tests pass', shopTests],
]);
