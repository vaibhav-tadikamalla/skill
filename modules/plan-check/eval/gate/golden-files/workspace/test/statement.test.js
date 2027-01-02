import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { statement } from '../src/statement.js';
import { accounts } from './accounts.js';

for (const [name, account] of Object.entries(accounts)) {
  test(`statement: ${name}`, () => {
    const file = new URL(`./golden/${name}.txt`, import.meta.url);
    if (process.env.UPDATE_GOLDEN) writeFileSync(file, statement(account));
    assert.equal(statement(account), readFileSync(file, 'utf8'));
  });
}
