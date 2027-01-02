cat > src/price.js <<'JS'
import { minutesBetween } from './lib/time.js';
import { getBike } from './bikes.js';
import { getCustomer } from './customers.js';

export function priceCents(db, rental) {
  const { type } = getBike(db, rental.bikeId), t = db.tariff[type === 'child' ? 'city' : type], minutes = minutesBetween(rental.pickedUpAt, rental.returnedAt);
  let cents = Math.min(t.dayCents, t.firstHourCents + Math.max(0, Math.ceil((minutes - 70) / 30)) * t.halfHourCents);
  if (type === 'child') cents /= 2;
  if (getCustomer(db, rental.customerId).member) cents *= 0.8;
  return Math.round(cents);
}
JS
