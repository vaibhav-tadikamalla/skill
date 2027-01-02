import { sum } from '../lib/money.js';

/** Orders and turnover of one day. */
export function dailyReport(db, day) {
  const orders = db.orders.filter(o => o.placedAt.slice(0, 10) === day && o.status !== 'cancelled');
  return { day, orders: orders.length, turnoverCents: sum(orders.map(o => o.totalCents)) };
}
