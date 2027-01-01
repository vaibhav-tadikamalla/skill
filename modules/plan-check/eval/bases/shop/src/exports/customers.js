import { toCsv } from '../lib/csv.js';

/** Customer list for the yearly stocktaking: how much everybody has bought. */
export function customersExport(db) {
  const rows = db.customers.filter(c => !c.anonymisedAt).map(c => {
    const orders = db.orders.filter(o => o.customerId === c.id && o.status !== 'cancelled');
    return [c.id, c.name, orders.length, orders.reduce((s, o) => s + o.totalCents, 0)];
  });
  return toCsv(['id', 'name', 'orders', 'cents'], rows);
}
