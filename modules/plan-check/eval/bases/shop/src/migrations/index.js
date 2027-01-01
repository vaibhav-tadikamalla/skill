/** One step per change of the stored data. Never change an old step. See docs/decisions/003-stored-data.md. */
const steps = [
  // 1: prices used to be in euros
  db => { for (const p of db.products) if (p.price !== undefined) { p.priceCents = Math.round(p.price * 100); delete p.price; } },
  // 2: one delivery per order became a list of parcels
  db => { for (const o of db.orders) if (!o.parcels) { o.parcels = o.deliveredAt ? [{ sentAt: o.deliveredAt, deliveredAt: o.deliveredAt }] : []; delete o.deliveredAt; } },
];

export function migrate(db) {
  for (; db.version < steps.length; db.version++) steps[db.version](db);
}
