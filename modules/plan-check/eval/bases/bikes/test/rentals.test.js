import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './data.js';

test('reserve, pick up, bring back', () => {
  const { app, clock } = shop();
  app.handle('POST', '/rentals', { bikeId: 'B1', customerId: 'C2', from: '2026-05-02T10:00', to: '2026-05-02T12:00' });
  clock.now = '2026-05-02T10:00';
  app.handle('POST', '/rentals/R1/pickup');
  clock.now = '2026-05-02T10:50';
  const { body } = app.handle('POST', '/rentals/R1/return');
  assert.equal(body.state, 'done');
  assert.equal(body.priceCents, 400);
  assert.equal(app.handle('GET', '/reports/income/2026-05').body.rentalsCents, 400);
});

test('not twice at the same time, but one after the other', () => {
  const { app } = shop();
  const at = (from, to) => app.handle('POST', '/rentals', { bikeId: 'B1', customerId: 'C1', from: `2026-05-03T${from}`, to: `2026-05-03T${to}` }).status;
  assert.deepEqual([at('10:00', '12:00'), at('11:00', '13:00'), at('12:00', '13:00')], [200, 409, 200]);
});

test('free bikes on the web page', () => {
  const { app } = shop();
  const { body } = app.handle('GET', '/public/bikes?type=city&from=2026-05-03T10:00&to=2026-05-03T11:00');
  assert.deepEqual(body.map(b => b.id), ['B1', 'B2']);
  assert.equal(body[0].boughtFor, undefined);
});
