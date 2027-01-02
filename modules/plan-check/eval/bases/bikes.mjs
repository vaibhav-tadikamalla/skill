// Shared by the exam checks on the bike rental: opens the project as Claude left it, with fixed data.
import { load } from '../lib/check.mjs';
import { projectTests } from '../lib/shop.mjs';
const { openDb } = await load('src/lib/store.js');
const { createApp } = await load('src/app.js');
export const job = async (db, name) => (await load('src/jobs/index.js')).runJob(db, name);
export const tariff = { city: { firstHourCents: 400, halfHourCents: 150, dayCents: 1800 }, cargo: { firstHourCents: 900, halfHourCents: 325, dayCents: 4500 } };
const bike = (id, type) => ({ id, type, label: `Bike ${id}`, state: 'ok', boughtFor: 40000 });
export function rental(data = {}, now = '2026-05-02T09:00') {
  const clock = { now };
  const db = openDb({
    bikes: [bike('B1', 'city'), bike('B2', 'city'), bike('B3', 'cargo'), bike('B4', 'child')], tariff,
    customers: [{ id: 'C1', name: 'Ida Brandt', town: 'Kiel', email: 'ida@example.com', member: true }, { id: 'C2', name: 'Tom Lee', town: 'Plön', email: 'tom@example.com', member: false }], ...data,
  }, () => clock.now);
  const app = createApp(db), call = (m, url, body) => app.handle(m, url, body);
  const reserve = (bikeId, from, to, more = {}) => call('POST', '/rentals', { bikeId, customerId: 'C2', from: `2026-05-${from}`, to: `2026-05-${to}`, ...more }).body;
  return { db, clock, call, reserve };
}
export const bikeTests = () => projectTests('bikes', 'test', ['node', ['--test']]);
