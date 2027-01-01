import { getCustomer } from '../customers/service.js';

/** What we know about a person. See docs/privacy.md, rule 1. */
export function personalData(db, id) {
  const c = getCustomer(db, id);
  return {
    name: c.name, email: c.email, address: c.address, newsletter: c.newsletter, since: c.createdAt,
    orders: db.orders.filter(o => o.customerId === id).map(o => ({ id: o.id, placedAt: o.placedAt, totalCents: o.totalCents })),
  };
}
