import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { migrate } from '../migrations/index.js';

const EMPTY = { version: 0, customers: [], products: [], orders: [], invoices: [], returns: [], coupons: [], audit: [], outbox: [] };

/** The data plus a clock. Tests hand in their own data and time. */
export function openDb(data = {}, now = () => new Date().toISOString()) {
  const db = { ...structuredClone(EMPTY), ...structuredClone(data) };
  migrate(db);
  Object.defineProperty(db, 'now', { value: now, enumerable: false });
  return db;
}

export const loadDb = file => openDb(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
export const saveDb = (db, file) => writeFileSync(file, JSON.stringify(db, null, 1));

export const nextId = (list, letter) => `${letter}${list.reduce((m, x) => Math.max(m, Number(x.id.slice(1))), 0) + 1}`;
