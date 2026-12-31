import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slug } from '../src/slug.js';

test('plain title', () => assert.equal(slug('Hello, big World!'), 'hello-big-world'));
test('accents', () => assert.equal(slug('Crème brûlée'), 'creme-brulee'));
