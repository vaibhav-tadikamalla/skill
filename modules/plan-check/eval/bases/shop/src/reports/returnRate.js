/** Share of orders of a year with at least one return, in percent with one decimal. */
export function returnRate(db, year) {
  const orders = db.orders.filter(o => o.status === 'sent' && new Date(o.placedAt).getUTCFullYear() === Number(year));
  const back = new Set(db.returns.map(r => r.orderId));
  return orders.length ? Math.round(orders.filter(o => back.has(o.id)).length / orders.length * 1000) / 10 : 0;
}
