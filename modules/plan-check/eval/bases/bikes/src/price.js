import { minutesBetween } from './lib/time.js';
import { getBike } from './bikes.js';

/** What a rental costs that has come back. See handbook/tariff.md. */
export function priceCents(db, rental) {
  const tariff = db.tariff[getBike(db, rental.bikeId).type];
  return Math.max(1, Math.ceil(minutesBetween(rental.pickedUpAt, rental.returnedAt) / 60)) * tariff.firstHourCents;
}
