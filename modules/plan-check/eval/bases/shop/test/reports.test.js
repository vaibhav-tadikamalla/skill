import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './data.js';

test('daily and monthly', () => {
  const { app } = shop();
  app.handle('POST', '/orders', { customerId: 'C1', items: [{ sku: 'pot', qty: 2 }] });
  app.handle('POST', '/orders', { customerId: 'C2', items: [{ sku: 'mug', qty: 1 }] });
  app.handle('POST', '/orders/O2/cancel');
  assert.deepEqual(app.handle('GET', '/reports/daily/2026-03-10').body, { day: '2026-03-10', orders: 1, turnoverCents: 10570 });
  assert.equal(app.handle('GET', '/reports/monthly/2026-03').body.customers, 1);
  assert.deepEqual(app.handle('GET', '/reports/bestsellers?from=2026-03-01&to=2026-03-31').body, [{ sku: 'pot', qty: 2 }]);
});
