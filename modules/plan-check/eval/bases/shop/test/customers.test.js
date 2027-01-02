import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './data.js';

test('the same e-mail only once', () => {
  const { app } = shop();
  assert.equal(app.handle('POST', '/customers', { name: 'X', email: 'ANNA@example.com' }).body.error, 'EMAIL_TAKEN');
});
test('a change goes to the log without the value', () => {
  const { db, app } = shop();
  app.handle('PATCH', '/customers/C1', { address: 'Neue Str. 9, Berlin' });
  assert.deepEqual(db.audit.at(-1).fields, ['address']);
  assert.doesNotMatch(JSON.stringify(db.audit), /Neue Str/);
});
test('search', () => {
  const { app } = shop();
  assert.deepEqual(app.handle('GET', '/customers?text=berlin').body.map(c => c.id), ['C1']);
});
