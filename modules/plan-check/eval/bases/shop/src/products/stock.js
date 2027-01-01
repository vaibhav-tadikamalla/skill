import { getProduct } from './service.js';

/** Takes pieces out of the free stock. Returns false, and takes nothing, when there are not enough. */
export function reserve(db, sku, qty) {
  const p = getProduct(db, sku);
  if (p.stock < qty) return false;
  p.stock -= qty;
  return true;
}

export function release(db, sku, qty) {
  getProduct(db, sku).stock += qty;
}
