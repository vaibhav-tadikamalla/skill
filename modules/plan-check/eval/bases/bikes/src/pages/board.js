import { page } from '../lib/html.js';

/** The screen behind the desk: who comes today. */
export function boardPage(db) {
  const today = db.now().slice(0, 10), names = new Map(db.customers.map(c => [c.id, c.name]));
  const rows = db.rentals.filter(r => r.state === 'reserved' && r.from.startsWith(today)).sort((a, b) => a.from.localeCompare(b.from))
    .map(r => '<tr><td>' + [r.from.slice(11), names.get(r.customerId), r.bikeId, r.wish].join('</td><td>') + '</td></tr>');
  return page('Today', `<table>${rows.join('')}</table>`);
}
