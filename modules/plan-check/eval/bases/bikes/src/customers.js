import { nextId, note } from './lib/store.js';
import { Problem } from './lib/problem.js';

export function getCustomer(db, id) {
  const c = db.customers.find(x => x.id === id);
  if (!c) throw new Problem('NO_CUSTOMER', 404);
  return c;
}

export function addCustomer(db, { name, town = '', email = '', member = false }) {
  if (!name?.trim()) throw new Problem('NAME_MISSING');
  const c = { id: nextId(db.customers, 'C'), name, town, email, member };
  db.customers.push(c);
  note(db, 'customer.added', c.id);
  return c;
}
