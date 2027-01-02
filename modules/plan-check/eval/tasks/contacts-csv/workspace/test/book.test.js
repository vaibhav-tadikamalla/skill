import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add } from '../src/book.js';

test('add', () => assert.equal(add([], { name: 'A', email: 'a@x.org' }).length, 1));
test('same email twice', () => assert.throws(() => add([{ name: 'A', email: 'a@x.org' }], { name: 'B', email: 'A@x.org' })));
