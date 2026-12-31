import { ordersFor } from './store.js';

export function monthlyReport(month) {
  const rows = ordersFor(month);
  rows.sort((a, b) => a.id - b.id);
  const cents = rows.reduce((sum, o) => sum + o.cents, 0);
  rows.push({ id: 'TOTAL', customer: '', cents });
  return rows.map(r => `${r.id} ${r.customer} ${(r.cents / 100).toFixed(2)}`).join('\n');
}
