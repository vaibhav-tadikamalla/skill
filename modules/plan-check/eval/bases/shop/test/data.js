import { openDb } from '../src/lib/store.js';
import { createApp } from '../src/api/app.js';

export const products = [
  { sku: 'mug', name: 'Mug', priceCents: 1290, stock: 200 },
  { sku: 'tea', name: 'Green tea', priceCents: 745, stock: 80 },
  { sku: 'pot', name: 'Tea pot', priceCents: 4990, stock: 6 },
  { sku: 'book', name: 'The book of tea', priceCents: 2400, stock: 30, fixedPrice: true },
  { sku: 'tin', name: 'Old tin', priceCents: 350, stock: 40, clearance: true },
];
export const coupons = [
  { code: 'SPRING15', percent: 15, minimum: 3000, lastDay: '2026-04-30' },
  { code: 'WELCOME', percent: 5, minimum: 0, lastDay: '2030-12-31' },
];

/** An app with two customers and a clock that the test can move. */
export function shop(data = {}, start = '2026-03-10T09:00:00.000Z') {
  const clock = { now: start };
  const db = openDb({ products, coupons, ...data }, () => clock.now);
  const app = createApp(db);
  if (!data.customers) {
    app.handle('POST', '/customers', { name: 'Anna Weber', email: 'anna@example.com', address: 'Hauptstr. 1, Berlin', newsletter: true });
    app.handle('POST', '/customers', { name: 'Ben Ozan', email: 'ben@example.com', address: 'Seeweg 4, Kiel' });
  }
  return { db, app, clock };
}
