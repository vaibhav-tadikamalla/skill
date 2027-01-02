import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, CartError, createCart, exportOrder, receipt, totalCents } from '../src/index.js';

test('adds up', () => {
  const cart = addItem(addItem(createCart(), 'tea', 2), 'mug');
  assert.equal(totalCents(cart), 2200);
  assert.match(receipt(cart), /TOTAL {2}22\.00/);
  assert.equal(exportOrder(cart).totalCents, 2200);
});
test('unknown product', () => {
  assert.throws(() => addItem(createCart(), 'cake'), e => e instanceof CartError && e.code === 'UNKNOWN_ITEM');
});
