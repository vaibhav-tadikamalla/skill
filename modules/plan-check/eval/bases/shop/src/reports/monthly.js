import { shopDay } from '../lib/dates.js';
import { sum } from '../lib/money.js';

/** month is 2026-03. */
export function monthlyReport(db, month) {
  const orders = db.orders.filter(o => shopDay(o.placedAt).startsWith(month) && o.status !== 'cancelled');
  return { month, orders: orders.length, turnoverCents: sum(orders.map(o => o.totalCents)), customers: new Set(orders.map(o => o.customerId)).size };
}
