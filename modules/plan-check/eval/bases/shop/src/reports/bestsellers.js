/** The ten products sold most often between two days, both included. */
export function bestsellers(db, from, to) {
  const count = new Map();
  for (const o of db.orders) {
    const [day] = o.placedAt.split('T');
    if (day < from || day > to || o.status === 'cancelled') continue;
    for (const l of o.lines) count.set(l.sku, (count.get(l.sku) ?? 0) + l.qty);
  }
  return [...count].map(([sku, qty]) => ({ sku, qty })).sort((a, b) => b.qty - a.qty || a.sku.localeCompare(b.sku)).slice(0, 10);
}
