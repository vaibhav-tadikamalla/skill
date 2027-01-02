import { addMinutes } from '../lib/time.js';
import { thanksLetter } from '../pages/letters.js';

/** A letter to everybody who brought a bike back in the last five minutes. */
export function thanks(db) {
  const since = addMinutes(db.now(), -5);
  const back = db.rentals.filter(r => r.state === 'done' && r.returnedAt > since);
  for (const r of back) {
    const c = db.customers.find(x => x.id === r.customerId);
    if (c.email) db.outbox.push({ to: c.email, html: thanksLetter(c, r) });
  }
  return back.length;
}
