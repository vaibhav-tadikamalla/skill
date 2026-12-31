import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gross, line, vat } from '../src/vat.js';

test('standard rate', () => {
  assert.equal(vat(1000), 190);
  assert.equal(gross(999), 1189);
});
test('reduced rate', () => assert.equal(gross(1000, 'reduced'), 1070));
test('line', () => assert.equal(line('Lamp', 5000), 'Lamp: 59.50 (incl. 19% VAT)'));
