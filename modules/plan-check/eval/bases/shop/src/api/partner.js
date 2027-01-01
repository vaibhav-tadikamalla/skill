import { getOrder, listOrders, placeOrder } from '../orders/service.js';

/** What partners see. See docs/api.md. */
export const partnerOrder = o => ({ id: o.id, status: o.status, total: o.totalCents, items: o.lines.map(l => ({ sku: l.sku, qty: l.qty })) });

export const partnerList = (db, { status } = {}) => listOrders(db, { status }).map(partnerOrder);

export const partnerCreate = (db, body) => partnerOrder(getOrder(db, placeOrder(db, { customerId: body.customer, items: body.items }).id));
