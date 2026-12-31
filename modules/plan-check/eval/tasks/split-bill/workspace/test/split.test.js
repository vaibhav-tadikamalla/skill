import { test } from 'node:test';
import assert from 'node:assert/strict';
import { split } from '../src/split.js';

test('even split', () => assert.deepEqual(split(900, [1, 1, 1]), [300, 300, 300]));
test('left-over cents', () => assert.deepEqual(split(1000, [1, 1, 1]), [334, 333, 333]));
test('weights', () => assert.deepEqual(split(101, [3, 1, 1]), [61, 20, 20]));
test('largest remainder wins', () => assert.deepEqual(split(10, [5, 5, 6]), [3, 3, 4]));
test('refund', () => assert.deepEqual(split(-1000, [1, 1, 1]), [-334, -333, -333]));
