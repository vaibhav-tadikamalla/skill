import { anonymise } from '../privacy/anonymise.js';

const YEARS = 3;

export function anonymiseOld(db) {
  const limit = new Date(db.now());
  limit.setUTCFullYear(limit.getUTCFullYear() - YEARS);
  const old = db.customers.filter(c => !c.anonymisedAt && [c.createdAt, ...db.orders.filter(o => o.customerId === c.id).map(o => o.placedAt)].every(t => Date.parse(t) < limit));
  for (const c of old) anonymise(db, c);
  return old.length;
}
