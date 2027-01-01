import { log } from '../lib/audit.js';
import { AppError, conflict } from '../lib/errors.js';
import { nextId } from '../lib/store.js';
import { getOrder } from '../orders/service.js';

/** The customer tells us what will come back. items: [{ sku, qty }] */
export function announceReturn(db, orderId, items) {
  const order = getOrder(db, orderId);
  if (order.status !== 'sent') throw conflict('ORDER_NOT_SENT', 'The order has not been sent');
  const back = db.returns.filter(r => r.orderId === orderId).flatMap(r => r.items);
  for (const { sku, qty } of items ?? []) {
    const bought = order.lines.filter(l => l.sku === sku).reduce((s, l) => s + l.qty, 0);
    const before = back.filter(b => b.sku === sku).reduce((s, b) => s + b.qty, 0);
    if (!Number.isInteger(qty) || qty < 1 || before + qty > bought) throw new AppError('RETURN_TOO_MANY', `Not that many of ${sku}`);
  }
  if (!items?.length) throw new AppError('ITEMS_INVALID');
  const ret = { id: nextId(db.returns, 'R'), orderId, items, announcedAt: db.now(), arrivedAt: null };
  db.returns.push(ret);
  log(db, 'return.announced', ret.id);
  return ret;
}
