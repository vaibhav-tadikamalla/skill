import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './data.js';

test('a return needs a sent order and not more than was bought', () => {
  const { app } = shop();
  app.handle('POST', '/orders', { customerId: 'C1', items: [{ sku: 'mug', qty: 2 }] });
  assert.equal(app.handle('POST', '/orders/O1/returns', { items: [{ sku: 'mug', qty: 1 }] }).status, 409);
  app.handle('POST', '/orders/O1/parcels', {});
  assert.equal(app.handle('POST', '/orders/O1/returns', { items: [{ sku: 'mug', qty: 1 }] }).status, 200);
  assert.equal(app.handle('POST', '/orders/O1/returns', { items: [{ sku: 'mug', qty: 2 }] }).body.error, 'RETURN_TOO_MANY');
});
