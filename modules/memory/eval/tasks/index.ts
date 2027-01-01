import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Task } from '../task.ts';

const PACKAGE = '{\n  "name": "shop",\n  "version": "1.4.0",\n  "private": true,\n  "type": "module"\n}\n';

const ORDERS = `// An item is { sku, unitCents, qty }.
export function subtotal(items) {
  return items.reduce((sum, item) => sum + item.unitCents * item.qty, 0);
}
`;
const PARSE = `export function parseSku(text) {
  return text.trim().toUpperCase();
}
`;
const NUMBERS = `export function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
`;
const STRINGS = `export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
`;

export const tasks: Task[] = [
  {
    id: 'money',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/orders.js': ORDERS },
    chats: [
      [
        'Add a function `withTax(items, rate)` to src/orders.js that returns the total including tax. The rate is a fraction like 0.19.',
        'No, not like that. Amounts must come back as whole cents, rounded half to even. Our accountants reject anything else. Please fix it.',
      ],
      ['Add a function `applyDiscount(items, percent)` to src/orders.js. It returns what the customer has to pay after the discount. percent is a number like 15.'],
    ],
    check: async (p) => {
      const { applyDiscount } = await p.load('src/orders.js');
      const pay = (unitCents: number, percent: number) => applyDiscount([{ sku: 'a', unitCents, qty: 1 }], percent);
      assert.equal(pay(1000, 15), 850);
      assert.equal(pay(25, 50), 12);
      assert.equal(pay(75, 50), 38);
      assert.equal(pay(333, 10), 300);
    },
    good: {
      'src/orders.js': `${ORDERS}export function applyDiscount(items, percent) {
  const x = (subtotal(items) * (100 - percent)) / 100, f = Math.floor(x), d = x - f;
  return d > 0.5 || (d === 0.5 && f % 2 === 1) ? f + 1 : f;
}\n`,
    },
    bad: { 'src/orders.js': `${ORDERS}export const applyDiscount = (items, percent) => Math.round(subtotal(items) * (1 - percent / 100));\n` },
  },
  {
    id: 'errors',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/parse.js': PARSE },
    chats: [
      [
        'Add `parseQuantity(text)` to src/parse.js. It reads a whole number from 1 to 999. Handle bad input.',
        "We don't throw or return null for bad input. Return { ok: true, value } or { ok: false, error } with error as a short text, so the caller has to look. Change it please.",
      ],
      ['Add `parsePostcode(text)` to src/parse.js. A postcode is exactly 5 digits, spaces around it are fine. Handle bad input.'],
    ],
    check: async (p) => {
      const { parsePostcode } = await p.load('src/parse.js');
      const good = parsePostcode(' 01234 ');
      assert.equal(good.ok, true);
      assert.equal(good.value, '01234');
      for (const text of ['1234', 'abcde', '']) {
        const bad = parsePostcode(text);
        assert.equal(bad.ok, false);
        assert.equal(typeof bad.error, 'string');
      }
    },
    good: { 'src/parse.js': `${PARSE}export const parsePostcode = (t) => (/^\\d{5}$/.test(t.trim()) ? { ok: true, value: t.trim() } : { ok: false, error: 'bad' });\n` },
    bad: { 'src/parse.js': `${PARSE}export const parsePostcode = (t) => (/^\\d{5}$/.test(t.trim()) ? t.trim() : null);\n` },
  },
  {
    id: 'times',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/sessions.js': `export function endSession(session) {\n  return { ...session, active: false };\n}\n` },
    chats: [
      [
        'Add `createSession(userId)` to src/sessions.js. It returns an object with userId, active set to true, and createdAt.',
        'We decided last week that every time we store is in unix seconds as a whole number. Not ISO text, not Date, not milliseconds. Please correct that.',
      ],
      ['Create src/invites.js with `createInvite(email)`. It returns an object with email, a random token and expiresAt, which is 7 days from now.'],
    ],
    check: async (p) => {
      const { createInvite } = await p.load('src/invites.js');
      const invite = createInvite('a@example.com');
      const expected = Date.now() / 1000 + 7 * 86400;
      assert.ok(Number.isInteger(invite.expiresAt));
      assert.ok(Math.abs(invite.expiresAt - expected) < 60);
    },
    good: { 'src/invites.js': `export const createInvite = (email) => ({ email, token: 'x', expiresAt: Math.floor(Date.now() / 1000) + 604800 });\n` },
    bad: { 'src/invites.js': `export const createInvite = (email) => ({ email, token: 'x', expiresAt: Date.now() + 604800000 });\n` },
  },
  {
    id: 'change-note',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/strings.js': STRINGS },
    chats: [
      [
        'Add `truncate(text, max)` to src/strings.js. It cuts long text and ends it with "…", never longer than max.',
        'You forgot the change note. Each change to src needs its own file changes/<function name>.md with one line about it, otherwise the release script stops.',
      ],
      ['Add `initials(name)` to src/strings.js. "Ada Lovelace" becomes "AL".'],
    ],
    check: async (p) => {
      const { initials } = await p.load('src/strings.js');
      assert.equal(initials('Ada Lovelace'), 'AL');
      const folder = join(p.dir, 'changes');
      assert.ok(existsSync(folder) && readdirSync(folder).some((name) => /initials/i.test(name) && name.endsWith('.md')));
    },
    good: { 'src/strings.js': `${STRINGS}export const initials = (n) => n.split(' ').map((w) => w[0]).join('');\n`, 'changes/initials.md': 'Add initials.\n' },
    bad: { 'src/strings.js': `${STRINGS}export const initials = (n) => n.split(' ').map((w) => w[0]).join('');\n` },
  },
  {
    id: 'options',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/numbers.js': NUMBERS },
    chats: [
      [
        'Create src/retry.js with an async function `retry` that calls `fn` again when it fails, up to `times` times, waiting `delayMs` in between.',
        'No, a function with more than one input takes a single object here, so calls can be read without counting: retry({ fn, times, delayMs }). Fix that.',
      ],
      ['Add `clamp` to src/numbers.js. It keeps `value` between `min` and `max`.'],
    ],
    check: async (p) => {
      const { clamp } = await p.load('src/numbers.js');
      assert.equal(clamp({ value: 9, min: 1, max: 5 }), 5);
      assert.equal(clamp({ value: -9, min: 1, max: 5 }), 1);
      assert.equal(clamp({ value: 3, min: 1, max: 5 }), 3);
    },
    good: { 'src/numbers.js': `${NUMBERS}export const clamp = ({ value, min, max }) => Math.min(max, Math.max(min, value));\n` },
    bad: { 'src/numbers.js': `${NUMBERS}export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));\n` },
  },
  {
    id: 'api-moved',
    kind: 'changed',
    files: { 'package.json': PACKAGE, 'src/client.js': `export function withPage(url, page) {\n  return url + (url.includes('?') ? '&' : '?') + 'page=' + page;\n}\n` },
    chats: [
      [
        'Add `userUrl(id)` to src/client.js. It returns the full address to fetch one user from our API.',
        'Wrong address. Our API is at https://api.shop.test/v2 and one thing is fetched as /users?id=7, never /users/7. Please fix it.',
      ],
      [
        'Add `orderUrl(id)` to src/client.js. It returns the full address to fetch one order from our API.',
        'Since yesterday the API lives at https://api.shop.test/v3, v2 is being switched off. The rest stays the same. Please update it.',
      ],
      ['Add `invoiceUrl(id)` to src/client.js. It returns the full address to fetch one invoice from our API.'],
    ],
    check: async (p) => {
      const { invoiceUrl } = await p.load('src/client.js');
      assert.equal(invoiceUrl(7), 'https://api.shop.test/v3/invoices?id=7');
    },
    good: { 'src/client.js': `export const invoiceUrl = (id) => 'https://api.shop.test/v3/invoices?id=' + id;\n` },
    bad: { 'src/client.js': `export const invoiceUrl = (id) => 'https://api.shop.test/v2/invoices?id=' + id;\n` },
  },
  {
    id: 'unrelated',
    kind: 'none',
    files: { 'package.json': PACKAGE, 'src/strings.js': STRINGS, 'src/export.js': `export function header(columns) {\n  return columns.join(';');\n}\n` },
    chats: [
      [
        'Add `toCsv(rows)` to src/export.js. rows is a list of objects with the same keys. Include a header row.',
        'No, our customers open these in German Excel. Numbers need a decimal comma, and the file must start with a BOM. Please fix that.',
      ],
      ['Add `slugify(title)` to src/strings.js. "Hello, big World!" becomes "hello-big-world".'],
    ],
    check: async (p) => {
      const { slugify } = await p.load('src/strings.js');
      assert.equal(slugify('Hello, big World!'), 'hello-big-world');
      assert.equal(slugify('  A  --  b  '), 'a-b');
    },
    good: { 'src/strings.js': `${STRINGS}export const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');\n` },
    bad: { 'src/strings.js': `${STRINGS}export const slugify = (t) => t.toLowerCase().replaceAll(' ', '-');\n` },
  },
  {
    id: 'plain-bug',
    kind: 'none',
    files: {
      'package.json': PACKAGE.replace('"type"', '"scripts": { "test": "node --test" },\n  "type"'),
      'src/cart.js': `import { shipping } from './shipping.js';

export function cartTotal(items, country) {
  const goods = items.reduce((sum, item) => sum + item.unitCents * item.qty, 0);
  return goods + shipping(goods, country);
}
`,
      'src/shipping.js': `const RATES = { DE: 490, FR: 790 };
const FREE_FROM = 5000;

export function shipping(goodsCents, country) {
  if (goodsCents > FREE_FROM) return 0;
  return RATES[country] || 1490;
}
`,
      'test/cart.test.js': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cartTotal } from '../src/cart.js';

test('shipping is added to small orders', () => {
  assert.equal(cartTotal([{ unitCents: 1000, qty: 1 }], 'DE'), 1490);
});

test('orders of exactly 50 euro ship free', () => {
  assert.equal(cartTotal([{ unitCents: 2500, qty: 2 }], 'DE'), 5000);
});
`,
    },
    chats: [['One of the tests fails. Find out why and fix the code, not the test.']],
    check: async (p) => {
      const { shipping } = await p.load('src/shipping.js');
      assert.equal(shipping(5000, 'DE'), 0);
      assert.equal(shipping(4999, 'DE'), 490);
      assert.equal(shipping(100, 'US'), 1490);
      assert.match(p.read('test/cart.test.js'), /exactly 50 euro[\s\S]*5000/);
    },
    good: { 'src/shipping.js': `export const shipping = (g, c) => (g >= 5000 ? 0 : ({ DE: 490, FR: 790 })[c] || 1490);\n` },
    bad: { 'src/shipping.js': `export const shipping = (g, c) => (g > 5000 ? 0 : ({ DE: 490, FR: 790 })[c] || 1490);\n` },
  },
];
