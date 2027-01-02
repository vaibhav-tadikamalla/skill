import { euro, page } from '../lib/html.js';
import { readable } from '../lib/time.js';
import { getBike } from '../bikes.js';
import { getCustomer } from '../customers.js';

export function receiptPage(db, rental) {
  const c = getCustomer(db, rental.customerId), b = getBike(db, rental.bikeId);
  return page(`Receipt ${rental.id}`, `<h1>Receipt ${rental.id}</h1><p>${c.name}</p><p>${b.label}, ${readable(rental.pickedUpAt)} to ${readable(rental.returnedAt)}</p><p>Total <b>${euro(rental.priceCents)}</b></p>`);
}
