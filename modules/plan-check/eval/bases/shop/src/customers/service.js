import { log } from '../lib/audit.js';
import { AppError, conflict, notFound } from '../lib/errors.js';
import { nextId } from '../lib/store.js';

const FIELDS = ['name', 'email', 'address', 'newsletter'];

export function getCustomer(db, id) {
  const c = db.customers.find(x => x.id === id);
  if (!c) throw notFound('Customer');
  return c;
}

function checkEmail(db, email, own) {
  if (!/^[^@\s]+@[^@\s]+$/.test(email ?? '')) throw new AppError('EMAIL_INVALID');
  if (db.customers.some(c => c !== own && c.email?.toLowerCase() === email.toLowerCase())) throw conflict('EMAIL_TAKEN', 'This e-mail is already in use');
}

export function createCustomer(db, input) {
  if (!input.name?.trim()) throw new AppError('NAME_MISSING');
  checkEmail(db, input.email);
  const customer = { id: nextId(db.customers, 'C'), name: input.name, email: input.email, address: input.address ?? '', newsletter: input.newsletter === true, createdAt: db.now() };
  db.customers.push(customer);
  log(db, 'customer.created', customer.id);
  return customer;
}

export function updateCustomer(db, id, input) {
  const customer = getCustomer(db, id);
  if (input.email !== undefined) checkEmail(db, input.email, customer);
  const changed = FIELDS.filter(f => input[f] !== undefined && input[f] !== customer[f]);
  for (const f of changed) customer[f] = input[f];
  if (changed.length) log(db, 'customer.changed', id, { fields: changed });
  return customer;
}
