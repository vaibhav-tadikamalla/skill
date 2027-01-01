import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './data.js';

test('an order takes stock, makes an invoice and has the right total', () => {
  const { db, app } = shop();
  const { body: o } = app.handle('POST', '/orders', { customerId: 'C1', items: [{ sku: 'mug', qty: 2 }, { sku: 'tea', qty: 10 }] });
  assert.equal(o.goodsCents, 2580 + 7077);
  assert.equal(o.totalCents, 9657 + 590);
  assert.equal(db.products[0].stock, 198);
  assert.equal(app.handle('GET', '/invoices/2026-0001').body.totalCents, o.totalCents);
});

test('nothing is reserved when one product is missing', () => {
  const { db, app } = shop();
  const r = app.handle('POST', '/orders', { customerId: 'C1', items: [{ sku: 'mug', qty: 2 }, { sku: 'pot', qty: 7 }] });
  assert.deepEqual([r.status, r.body.error], [409, 'OUT_OF_STOCK']);
  assert.equal(db.products[0].stock, 200);
});

test('open, packed, sent', () => {
  const { app } = shop();
  app.handle('POST', '/orders', { customerId: 'C1', items: [{ sku: 'mug', qty: 1 }] });
  assert.equal(app.handle('POST', '/orders/O1/pack').body.status, 'packed');
  assert.equal(app.handle('POST', '/orders/O1/parcels', {}).body.status, 'sent');
  assert.equal(app.handle('POST', '/orders/O1/cancel').body.error, 'ORDER_NOT_OPEN');
});
