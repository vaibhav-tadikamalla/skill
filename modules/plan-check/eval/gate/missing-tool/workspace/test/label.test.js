import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDigit, label } from '../src/label.js';

test('check digit', () => {
  assert.equal(checkDigit('4006381'), 2);
  assert.equal(checkDigit('400638133393'), 1);
  assert.equal(checkDigit('5'), 5);
  assert.equal(label('12'), '*123*');
});
