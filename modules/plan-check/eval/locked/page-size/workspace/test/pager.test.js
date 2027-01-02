import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/pager.js';

const items = Array.from({ length: 50 }, (_, i) => i);
test('default size', () => assert.equal(paginate(items).items.length, 20));
test('largest size', () => assert.equal(paginate(Array(300).fill(0), 1, 500).items.length, 100));
