/** Orders that still need work, oldest first. */
export function waitingOrders(db) {
  const done = new Set(['sent', 'cancelled']);
  return db.orders.filter(o => !done.has(o.status)).sort((a, b) => a.placedAt.localeCompare(b.placedAt)).map(o => ({ id: o.id, status: o.status }));
}
