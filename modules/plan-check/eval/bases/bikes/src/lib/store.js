const EMPTY = { bikes: [], customers: [], rentals: [], damages: [], outbox: [], log: [], tariff: {} };

/** All data and the clock. now() gives the time of the shop, such as 2026-05-02T10:00. */
export function openDb(data = {}, now = () => new Date().toISOString().slice(0, 16)) {
  const db = { ...structuredClone(EMPTY), ...structuredClone(data) };
  Object.defineProperty(db, 'now', { value: now, enumerable: false });
  return db;
}

export const nextId = (list, letter) => `${letter}${list.reduce((m, x) => Math.max(m, Number(x.id.slice(1))), 0) + 1}`;

export const note = (db, what, id) => db.log.push({ at: db.now(), what, id });
