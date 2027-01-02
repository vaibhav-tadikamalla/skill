import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runJob } from '../src/jobs/registry.js';
import { shop } from './data.js';

test('a paid invoice gets no reminder', () => {
  const { db, app, clock } = shop();
  app.handle('POST', '/orders', { customerId: 'C1', items: [{ sku: 'mug', qty: 1 }] });
  app.handle('POST', '/invoices/2026-0001/pay');
  clock.now = '2026-06-01T02:00:00.000Z';
  assert.equal(runJob(db, 'reminders'), 0);
});
test('old orders are cancelled', () => {
  const { db, app, clock } = shop();
  app.handle('POST', '/orders', { customerId: 'C1', items: [{ sku: 'mug', qty: 1 }] });
  clock.now = '2026-04-20T02:00:00.000Z';
  assert.equal(runJob(db, 'autoCancel'), 1);
  assert.equal(db.products[0].stock, 200);
});
