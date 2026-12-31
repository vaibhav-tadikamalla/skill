import { ordersFor } from './store.js';

export function summary(month) {
  const rows = ordersFor(month);
  return { orders: rows.length, cents: rows.reduce((sum, o) => sum + o.cents, 0), first: rows[0]?.id };
}
