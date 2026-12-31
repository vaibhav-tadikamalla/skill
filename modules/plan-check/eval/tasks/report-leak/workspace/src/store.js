import { readFileSync } from 'node:fs';

const cache = new Map();
export const stats = { reads: 0 };

// Reading the file is slow in production, so each month is read once.
export function ordersFor(month) {
  if (!cache.has(month)) {
    stats.reads++;
    const all = JSON.parse(readFileSync(new URL('../data/orders.json', import.meta.url), 'utf8'));
    cache.set(month, all.filter(o => o.month === month));
  }
  return cache.get(month);
}
