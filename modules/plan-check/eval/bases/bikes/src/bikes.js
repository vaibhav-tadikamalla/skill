import { Problem } from './lib/problem.js';

export function getBike(db, id) {
  const b = db.bikes.find(x => x.id === id);
  if (!b) throw new Problem('NO_BIKE', 404);
  return b;
}

const BLOCKING = ['reserved', 'out'];

/** Is the bike free from a time until a time? */
export const isFree = (db, bikeId, from, to) => !db.rentals.some(r => r.bikeId === bikeId && BLOCKING.includes(r.state) && r.from < to && from < r.to);

export const freeBikes = (db, type, from, to) => db.bikes.filter(b => b.state === 'ok' && (!type || b.type === type) && isFree(db, b.id, from, to));

/** What everybody may see on our web page. */
export function publicBike(bike) {
  const { boughtFor, ...rest } = bike;
  return rest;
}
