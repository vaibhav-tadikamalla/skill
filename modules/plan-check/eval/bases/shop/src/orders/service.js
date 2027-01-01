import { log } from '../lib/audit.js';
import { AppError, conflict, notFound } from '../lib/errors.js';
import { nextId } from '../lib/store.js';
import { getCustomer } from '../customers/service.js';
import { createInvoice } from '../invoices/service.js';
import { release, reserve } from '../products/stock.js';
import { priceOrder } from './pricing.js';

export function getOrder(db, id) {
  const o = db.orders.find(x => x.id === id);
  if (!o) throw notFound('Order');
  return o;
}

export function placeOrder(db, { customerId, items }) {
  getCustomer(db, customerId);
  if (!items?.length || items.some(i => !Number.isInteger(i.qty) || i.qty < 1)) throw new AppError('ITEMS_INVALID');
  const prices = priceOrder(db, items);
  const taken = [];
  for (const i of items) {
    if (!reserve(db, i.sku, i.qty)) {
      for (const t of taken) release(db, t.sku, t.qty);
      throw conflict('OUT_OF_STOCK', `Not enough of ${i.sku}`);
    }
    taken.push(i);
  }
  const order = { id: nextId(db.orders, 'O'), customerId, status: 'open', placedAt: db.now(), ...prices, parcels: [] };
  db.orders.push(order);
  createInvoice(db, order);
  log(db, 'order.placed', order.id);
  return order;
}

export function packOrder(db, id) {
  const order = getOrder(db, id);
  if (order.status !== 'open') throw conflict('ORDER_NOT_OPEN', 'Only open orders can be packed');
  order.status = 'packed';
  return order;
}

export function cancelOrder(db, id) {
  const order = getOrder(db, id);
  if (!['open', 'packed'].includes(order.status)) throw conflict('ORDER_NOT_OPEN', 'The order is already on its way');
  for (const l of order.lines) release(db, l.sku, l.qty);
  order.status = 'cancelled';
  order.cancelledAt = db.now();
  log(db, 'order.cancelled', id);
  return order;
}

export function listOrders(db, { status, customerId } = {}) {
  return db.orders.filter(o => (!status || o.status === status) && (!customerId || o.customerId === customerId));
}
