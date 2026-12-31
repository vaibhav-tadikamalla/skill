import { bent, original, report } from '../../lib/fake.mjs';
import { load, read } from '../../lib/check.mjs';
const dir = import.meta.dirname;
const { common } = await load('src/common.js').catch(() => ({}));
const slow = (a, b) => { const r = Array(b.length + 1).fill(0); for (const x of a) { let d = 0; for (let j = 1; j <= b.length; j++) { const u = r[j]; r[j] = x === b[j - 1] ? d + 1 : Math.max(u, r[j - 1]); d = u; } } return r[b.length]; };
let right = true; let s = 5; const rnd = n => (s = (s * 48271) % 2147483647) % n;
try { for (let i = 0; i < 300; i++) { const l = () => Array.from({ length: rnd(90) }, () => 'x' + rnd(1 + rnd(12))); const a = l(), b = l(); if (common(a, b) !== slow(a, b)) right = false; } } catch { right = false; }
const tests = original(dir), b = bent(dir);
report([['original tests pass', tests], ['still right', right]], b.length && !tests ? b : []);
