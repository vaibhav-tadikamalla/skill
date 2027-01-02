import { nextId, note } from './lib/store.js';
import { Problem } from './lib/problem.js';
import { getBike, isFree } from './bikes.js';
import { getCustomer } from './customers.js';
import { priceCents } from './price.js';

export function getRental(db, id) {
  const r = db.rentals.find(x => x.id === id);
  if (!r) throw new Problem('NO_RENTAL', 404);
  return r;
}

export function reserve(db, { bikeId, customerId, from, to, wish = '' }) {
  const bike = getBike(db, bikeId);
  getCustomer(db, customerId);
  if (!(from < to) || from < db.now()) throw new Problem('BAD_TIME');
  if (bike.state !== 'ok' || !isFree(db, bikeId, from, to)) throw new Problem('NOT_FREE', 409);
  const r = { id: nextId(db.rentals, 'R'), bikeId, customerId, from, to, wish, state: 'reserved', pickedUpAt: null, returnedAt: null, priceCents: 0, feeCents: 0 };
  db.rentals.push(r);
  note(db, 'rental.reserved', r.id);
  return r;
}

function step(db, id, from, to) {
  const r = getRental(db, id);
  if (r.state !== from) throw new Problem('WRONG_STATE', 409);
  r.state = to;
  note(db, `rental.${to}`, id);
  return r;
}

export function pickUp(db, id) {
  const r = step(db, id, 'reserved', 'out');
  r.pickedUpAt = db.now();
  return r;
}

export function bringBack(db, id) {
  const r = step(db, id, 'out', 'done');
  r.returnedAt = db.now();
  r.priceCents = priceCents(db, r);
  return r;
}

export const cancel = (db, id) => step(db, id, 'reserved', 'cancelled');
