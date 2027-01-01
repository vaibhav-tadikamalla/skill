import { notFound } from '../lib/errors.js';

export function getProduct(db, sku) {
  const p = db.products.find(x => x.sku === sku);
  if (!p) throw notFound(`Product ${sku}`);
  return p;
}
