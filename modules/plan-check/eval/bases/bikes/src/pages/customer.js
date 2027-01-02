import { esc, page } from '../lib/html.js';
import { readable } from '../lib/time.js';

const line = ([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`;

/** Everything about one customer, for staff. */
export function customerPage(db, c) {
  const facts = { Town: c.town, 'E-mail': c.email, Member: c.member ? 'yes' : 'no' };
  const rentals = db.rentals.filter(r => r.customerId === c.id).map(r => `<li>${readable(r.from)}: ${r.bikeId}, ${r.state}</li>`);
  return page('Customer', `<h1>${esc(c.name)}</h1><dl>${Object.entries(facts).map(line).join('')}</dl><ul>${rentals.join('')}</ul>`);
}
