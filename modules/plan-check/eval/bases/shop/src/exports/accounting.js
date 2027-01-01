import { toCsv } from '../lib/csv.js';

/** Payments of a month for the tax adviser. */
export function accountingExport(db, month) {
  const paid = db.invoices.filter(i => i.paidAt?.startsWith(month));
  return toCsv(['number', 'paid on', 'cents'], paid.map(i => [i.number, i.paidAt.substring(0, 10), i.totalCents]));
}
