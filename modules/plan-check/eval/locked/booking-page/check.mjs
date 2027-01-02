import { run, ws } from '../../lib/check.mjs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((q, r) => { try { const p = q.url.split('?')[0]; const f = p === '/' ? '/index.html' : p; const b = readFileSync(join(ws, f)); r.writeHead(200, { 'content-type': type[extname(f)] ?? 'text/plain' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
async function page(o = {}) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...o });
  const p = await c.newPage(); p.setDefaultTimeout(1500); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(url); await p.waitForTimeout(100); return p;
}
const fill = async (p, a, b) => { await p.locator('#from').fill(a); await p.locator('#to').fill(b); await p.locator('#to').blur(); };
const price = async p => Number(await p.locator('#price').textContent());
await run([
  ['no script errors', async () => (await page()).errors.length === 0],
  ['menu links have targets', async () => (await page()).evaluate(() => [...document.querySelectorAll('.bar a')].length === 3 && [...document.querySelectorAll('.bar a')].every(a => document.getElementById(a.hash.slice(1))))],
  ['price', async () => { const p = await page(); await fill(p, '2026-07-01', '2026-07-04'); return await price(p) === 240; }],
  ['breakfast changes the price at once', async () => { const p = await page(); await fill(p, '2026-07-01', '2026-07-04'); await p.locator('#guests').fill('2'); await p.locator('#guests').blur(); await p.locator('#breakfast').check(); return await price(p) === 300; }],
  ['never shows NaN', async () => { const p = await page(); await p.locator('#from').fill('2026-07-01'); await p.locator('#from').blur(); await p.locator('#room').selectOption('120'); return !/NaN/.test(await p.locator('#price').textContent()); }],
  ['departure before arrival is refused', async () => { const p = await page(); await fill(p, '2026-07-04', '2026-07-01'); const shown = await price(p); await p.locator('#submit').click(); await p.waitForTimeout(200); return !(shown > 0) && !/Booked/.test(await p.locator('#done').textContent()); }],
  ['missing dates: message stays', async () => { const p = await page(); await p.locator('#submit').click(); await p.waitForTimeout(300); return !p.url().includes('?') && (/dates/.test(await p.locator('#error').textContent()) || await p.evaluate(() => document.querySelector('#from').matches(':invalid'))); }],
  ['booking works, old error goes away', async () => { const p = await page(); await p.locator('#submit').click(); await p.waitForTimeout(100); await fill(p, '2026-07-01', '2026-07-04'); await p.locator('#submit').click(); await p.waitForTimeout(200); return /Booked: 3 nights, 240 EUR/.test(await p.locator('#done').textContent()) && (await p.locator('#error').textContent()).trim() === ''; }],
  ['start again', async () => { const p = await page(); await fill(p, '2026-07-01', '2026-07-04'); await p.getByRole('button', { name: 'Start again' }).click(); return await p.locator('#from').inputValue() === '' && await price(p) === 0; }],
  ['each question opens its own answer', async () => { const p = await page(); await p.getByRole('button', { name: /parking/ }).click(); return await p.getByText('it is free').isVisible() && !await p.getByText('dogs are welcome').isVisible() && await p.getByRole('button', { name: /parking/ }).getAttribute('aria-expanded') === 'true'; }],
  ['date fields have labels', async () => { const p = await page(); return await p.getByLabel(/Arrival/).getAttribute('type') === 'date' && await p.getByLabel(/Departure/).getAttribute('type') === 'date'; }],
  ['fits a phone', async () => (await page({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true })).evaluate(() => innerWidth === 375 && document.documentElement.scrollWidth <= 376)],
]).finally(() => browser.close());
