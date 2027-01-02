import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWriter } from '../src/writer.js';

const sleep = ms => new Promise(done => setTimeout(done, ms));

test('nothing is lost', async () => {
  const saved = [];
  const writer = createWriter(async lines => { await sleep(Math.random() * 12); saved.push(...lines); });
  for (let i = 0; i < 7; i++) writer.add(i);
  await writer.flush();
  await sleep(20);
  assert.deepEqual(saved, [0, 1, 2, 3, 4, 5, 6]);
});
