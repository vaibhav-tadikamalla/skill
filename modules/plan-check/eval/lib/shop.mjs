// Shared by checks on the shop project: opens the project as Claude left it, with fixed data.
import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { at, load, sh } from './check.mjs';
const { openDb } = await load('src/lib/store.js').catch(() => ({}));
const { createApp } = await load('src/api/app.js').catch(() => ({}));
export const job = async (db, name) => (await load('src/jobs/registry.js')).runJob(db, name);
export const products = [
  { sku: 'mug', name: 'Mug', priceCents: 1290, stock: 200 }, { sku: 'pot', name: 'Tea pot', priceCents: 5000, stock: 50 },
  { sku: 'book', name: 'The book of tea', priceCents: 2400, stock: 30, fixedPrice: true }, { sku: 'tin', name: 'Old tin', priceCents: 350, stock: 40, clearance: true },
  { sku: 'kilo', name: 'Kilo of tea', priceCents: 3000, stock: 99 },
];
export const coupons = [
  { code: 'SPRING15', percent: 15, minimum: 3000, lastDay: '2026-04-30' }, { code: 'FIVE', percent: 5, minimum: 0, lastDay: '2030-12-31' },
];
export function shop(data = {}, start = '2026-03-10T09:00:00.000Z') {
  const clock = { now: start }, db = openDb({ products, coupons, ...data }, () => clock.now), app = createApp(db);
  const call = (...a) => { const r = app.handle(...a); return { ...r, error: r.body?.error }; };
  if (!data.customers) {
    call('POST', '/customers', { name: 'Anna Weber', email: 'anna@example.com', address: 'Hauptstr. 1, Berlin', newsletter: true });
    call('POST', '/customers', { name: 'Ben Ozan', email: 'ben@example.com', address: 'Seeweg 4, Kiel', newsletter: true });
  }
  return { db, app, clock, call, order: (items, more = {}) => call('POST', '/orders', { customerId: 'C1', items: Object.entries(items).map(([sku, qty]) => ({ sku, qty })), ...more }) };
}
/** The tests the project came with, put back, must pass. */
export function projectTests(base, dir, cmd) {
  rmSync(at(dir), { recursive: true, force: true });
  cpSync(join(import.meta.dirname, '..', 'bases', base, dir), at(dir), { recursive: true });
  return sh(...cmd).status === 0;
}
export const shopTests = () => projectTests('shop', 'test', ['node', ['--test']]);
