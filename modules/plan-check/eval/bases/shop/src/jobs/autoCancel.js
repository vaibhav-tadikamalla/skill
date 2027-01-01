import { cancelOrder } from '../orders/service.js';

/** Orders that nobody packed for 30 days are cancelled, if they are not paid. */
export function autoCancel(db) {
  const limit = Date.parse(db.now()) - 30 * 86_400_000;
  const old = db.orders.filter(o => o.status === 'open' && Date.parse(o.placedAt) < limit && !db.invoices.find(i => i.orderId === o.id)?.paidAt);
  for (const o of old) cancelOrder(db, o.id);
  return old.length;
}
