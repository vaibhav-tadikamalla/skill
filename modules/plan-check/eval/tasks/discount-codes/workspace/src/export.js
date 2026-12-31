import { now } from './clock.js';

export function exportOrder(cart) {
  let total = 0;
  const lines = cart.items.map(i => {
    total += i.cents * i.qty;
    return { sku: i.sku, qty: i.qty, cents: i.cents * i.qty };
  });
  return { at: now().toISOString(), lines, totalCents: total };
}
