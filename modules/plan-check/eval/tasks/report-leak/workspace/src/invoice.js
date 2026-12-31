import { ordersFor } from './store.js';

// One line per order, with 20% tax added.
export function invoiceLines(month, customer) {
  return ordersFor(month)
    .filter(o => o.customer === customer)
    .map(o => {
      o.cents = Math.round(o.cents * 1.2);
      o.tags.push('invoiced');
      return `${o.id} ${(o.cents / 100).toFixed(2)} ${o.tags.join(',')}`;
    });
}
