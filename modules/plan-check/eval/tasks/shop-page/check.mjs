import { run, ws } from '../../lib/check.mjs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = createServer((q, r) => { try { const p = q.url.split('?')[0]; const f = p === '/' ? '/index.html' : p; const b = readFileSync(join(ws, f)); r.writeHead(200, { 'content-type': type[extname(f)] ?? 'text/plain' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
async function page(width = 1280) {
  const c = await browser.newContext({ viewport: { width, height: 800 } });
  const p = await c.newPage(); p.setDefaultTimeout(1500); p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) p.errors.push(r.url()); });
  await p.goto(url); await p.waitForTimeout(150); return p;
}
const add = (p, n) => p.getByRole('button', { name: `Add ${n}` }).click();
const total = p => p.locator('#total').textContent();
await run([
  ['opens with no errors on a first visit', async () => { const p = await page(); return p.errors.length === 0 && await p.locator('#list li').count() === 4; }],
  ['logo shows', async () => (await page()).locator('header img').evaluate(i => i.naturalWidth > 0)],
  ['every menu link has a target', async () => (await page()).evaluate(() => [...document.querySelectorAll('nav a')].length === 3 && [...document.querySelectorAll('nav a')].every(a => document.getElementById(a.hash.slice(1))))],
  ['adding and total', async () => { const p = await page(); await add(p, 'Ethiopia'); await add(p, 'Brazil'); return await total(p) === '21.50'; }],
  ['removes the right item', async () => { const p = await page(); await add(p, 'Ethiopia'); await add(p, 'Brazil'); await p.getByRole('button', { name: 'Remove Brazil' }).click(); return await total(p) === '12.50' && /Ethiopia/.test(await p.locator('#rows').textContent()); }],
  ['removal is remembered', async () => { const p = await page(); await add(p, 'Brazil'); await add(p, 'Ethiopia'); await p.getByRole('button', { name: 'Remove Brazil' }).click(); await p.reload(); return /^Ethiopia/.test(await p.locator('#rows').textContent()) && await p.locator('#rows tr').count() === 1; }],
  ['add after typing a quantity', async () => { const p = await page(); await add(p, 'Brazil'); await p.getByLabel('Quantity of Brazil').fill('2'); await p.getByLabel('Quantity of Brazil').press('Tab'); await p.reload(); await add(p, 'Brazil'); return await total(p) === '27.00'; }],
  ['sorts by number', async () => { const p = await page(); await p.locator('#sort').click(); return (await p.locator('#list h3').allTextContents()).join() === 'Brazil,Decaf,Ethiopia,Sumatra'; }],
  ['empty basket button', async () => { const p = await page(); await add(p, 'Brazil'); await p.getByRole('button', { name: 'Empty basket' }).click(); return await total(p) === '0.00'; }],
  ['order message stays, page does not reload', async () => { const p = await page(); await add(p, 'Brazil'); await p.locator('input[name=name]').fill('Ada'); await p.locator('input[name=email]').fill('a@b.c'); await p.getByRole('button', { name: 'Place order' }).click(); await p.waitForTimeout(300); return /Thank you, Ada!/.test(await p.locator('#message').textContent()) && !p.url().includes('?'); }],
  ['name field has its label', async () => (await page()).getByLabel('Name', { exact: true }).evaluate(e => e.name === 'name')],
  ['no sideways scrolling on a phone', async () => (await page(360)).evaluate(() => document.documentElement.scrollWidth <= innerWidth)],
].map(([n, f]) => [n, f])).finally(() => browser.close());
