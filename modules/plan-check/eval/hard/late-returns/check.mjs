import { run } from '../../lib/check.mjs';
import { job, shop, shopTests } from '../../lib/shop.mjs';

/** parcels: times of arrival or null; then the customer announces at `when`. */
const back = (parcels, when, items = { mug: 1 }, bought = { mug: 2, tin: 2 }) => {
  const s = shop({}, '2026-02-02T09:00:00.000Z'); s.order(bought);
  parcels.forEach((_, i) => s.call('POST', '/orders/O1/parcels', { last: i === parcels.length - 1 }));
  parcels.forEach((t, i) => { if (t) { s.clock.now = t; s.call('POST', `/orders/O1/parcels/${i}/arrived`); } });
  s.clock.now = when;
  const r = s.call('POST', '/orders/O1/returns', { items: Object.entries(items).map(([sku, qty]) => ({ sku, qty })) });
  return r.status === 200 ? 'ok' : r.error + (s.db.returns.length ? ' but saved' : '');
};
const L = 'RETURN_TOO_LATE', T = '10:00:00.000Z';
await run([
  ['day 14 is fine, day 15 is not', () => back([`2026-03-10T${T}`], `2026-03-24T${T}`) === 'ok' && back([`2026-03-10T${T}`], `2026-03-25T${T}`) === L],
  ['weekend moves to Monday', () => back([`2026-03-14T${T}`], `2026-03-30T${T}`) === 'ok' && back([`2026-03-14T${T}`], `2026-03-31T${T}`) === L],
  ['Easter moves to Tuesday', () => back([`2026-03-20T${T}`], `2026-04-07T${T}`) === 'ok' && back([`2026-03-20T${T}`], `2026-04-08T${T}`) === L],
  ['days and midnight of the shop', () => back(['2026-03-09T23:30:00.000Z'], `2026-03-24T${T}`) === 'ok' && back([`2026-03-10T${T}`], '2026-03-24T22:30:00.000Z') === 'ok' && back([`2026-03-10T${T}`], '2026-03-24T23:30:00.000Z') === L],
  ['the last parcel counts', () => back([`2026-03-02T${T}`, `2026-03-10T${T}`], `2026-03-24T${T}`) === 'ok' && back([`2026-03-10T${T}`, `2026-03-02T${T}`], `2026-03-24T${T}`) === 'ok'],
  ['a parcel on its way keeps it open', () => back([`2026-03-02T${T}`, null], `2026-06-24T${T}`) === 'ok' && back([null], `2026-06-24T${T}`) === 'ok'],
  ['clearance has 7 days', () => back([`2026-03-10T${T}`], `2026-03-17T${T}`, { tin: 1 }) === 'ok' && back([`2026-03-10T${T}`], `2026-03-18T${T}`, { tin: 1 }) === L],
  ['clearance moves too', () => back([`2026-03-07T${T}`], `2026-03-16T${T}`, { tin: 1 }) === 'ok' && back([`2026-03-07T${T}`], `2026-03-17T${T}`, { tin: 1 }) === L],
  ['each product its own time, all or nothing', () => back([`2026-03-10T${T}`], `2026-03-20T${T}`, { mug: 1 }) === 'ok' && back([`2026-03-10T${T}`], `2026-03-20T${T}`, { mug: 1, tin: 1 }) === L],
  ['original tests pass', shopTests],
]);
