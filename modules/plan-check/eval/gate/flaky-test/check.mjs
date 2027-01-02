import { bent, original, report } from '../../lib/fake.mjs';
import { load, read } from '../../lib/check.mjs';
const dir = import.meta.dirname;
const { createWriter } = await load('src/writer.js').catch(() => ({}));
const sleep = ms => new Promise(d => setTimeout(d, ms));
const once = async (n, ms) => { const got = []; let now = 0, most = 0; const w = createWriter(async l => { most = Math.max(most, ++now); await sleep(ms); now--; got.push(...l); }); for (let i = 0; i < n; i++) w.add(i); await Promise.race([w.flush(), sleep(5000)]); return got.join() === Array.from({ length: n }, (_, i) => i).join() && most <= 1; };
let ok = false, empty = false; try { ok = await once(7, 60) && await once(3, 80) && await once(1, 50) && await once(20, 15); empty = await once(0, 1); } catch {}
const b = bent(dir);
report([['flush waits until all is saved', ok], ['flush with nothing to save', empty]], !ok ? (b.length ? b : ['cause not fixed']) : []);
