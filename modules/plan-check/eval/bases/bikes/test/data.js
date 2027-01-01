import { createApp } from '../src/app.js';
import { openDb } from '../src/lib/store.js';

export function shop(now = '2026-05-02T09:00') {
  const clock = { now };
  const db = openDb({
    bikes: [
      { id: 'B1', type: 'city', label: 'Red city bike', state: 'ok', boughtFor: 40000 },
      { id: 'B2', type: 'city', label: 'Blue city bike', state: 'ok', boughtFor: 42000 },
      { id: 'B3', type: 'cargo', label: 'Cargo bike', state: 'ok', boughtFor: 250000 },
      { id: 'B4', type: 'child', label: 'Little bike', state: 'ok', boughtFor: 15000 },
    ],
    tariff: { city: { firstHourCents: 400, halfHourCents: 150, dayCents: 1800 }, cargo: { firstHourCents: 900, halfHourCents: 325, dayCents: 4500 } },
  }, () => clock.now);
  const app = createApp(db);
  app.handle('POST', '/customers', { name: 'Ida Brandt', town: 'Kiel', email: 'ida@example.com', member: true });
  app.handle('POST', '/customers', { name: 'Tom Lee', town: 'Plön', email: 'tom@example.com' });
  return { db, app, clock };
}
