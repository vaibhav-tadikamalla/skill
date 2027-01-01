cat > src/price.js <<'JS'
import { minutesBetween } from './lib/time.js';
import { getBike } from './bikes.js';
import { getCustomer } from './customers.js';

const DAY = 24 * 60, FREE = 10;

/** What a rental costs that has come back. See handbook/tariff.md. */
export function priceCents(db, rental) {
  const { type } = getBike(db, rental.bikeId), child = type === 'child';
  const t = db.tariff[child ? 'city' : type], minutes = minutesBetween(rental.pickedUpAt, rental.returnedAt);
  const days = Math.floor(minutes / DAY), rest = minutes % DAY;
  let cents = days * t.dayCents;
  if (!days || rest > FREE) cents += Math.min(t.dayCents, t.firstHourCents + Math.max(0, Math.ceil((rest - 60 - FREE) / 30)) * t.halfHourCents);
  return Math.floor((cents * (child ? 5 : 10) * (getCustomer(db, rental.customerId).member ? 8 : 10) + 50) / 100);
}
JS
