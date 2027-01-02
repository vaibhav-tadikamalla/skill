/** Money of a month, such as 2026-05: rentals by the day they came back, fees by the reserved day. */
export function income(db, month) {
  const rentals = db.rentals.filter(r => r.state === 'done' && r.returnedAt.startsWith(month)).reduce((s, r) => s + r.priceCents, 0);
  const fees = db.rentals.filter(r => r.state === 'noshow' && r.from.startsWith(month)).reduce((s, r) => s + r.feeCents, 0);
  return { month, rentalsCents: rentals, feesCents: fees };
}

/** How many minutes each bike was out. */
export function usage(db) {
  const out = {};
  for (const r of db.rentals) if (r.returnedAt) out[r.bikeId] = (out[r.bikeId] ?? 0) + (Date.parse(r.returnedAt) - Date.parse(r.pickedUpAt)) / 60_000;
  return out;
}
