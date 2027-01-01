import { getOrder } from '../orders/service.js';
import { orderNews } from './templates.js';

/** Letters wait in the outbox. The mail program takes them from there. */
export const send = (db, to, mail) => db.outbox.push({ at: db.now(), to, ...mail });

export function sendOrderNews(db, orderId) {
  const order = getOrder(db, orderId), c = db.customers.find(x => x.id === order.customerId);
  if (c?.email) send(db, c.email, orderNews(order));
}
