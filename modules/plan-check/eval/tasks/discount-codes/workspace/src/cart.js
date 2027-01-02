import { readFileSync } from 'node:fs';
import { CartError } from './errors.js';

const products = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url), 'utf8'));

export const createCart = () => ({ items: [] });

export function addItem(cart, sku, qty = 1) {
  const product = products[sku];
  if (!product) throw new CartError('UNKNOWN_ITEM', `No product "${sku}"`);
  const old = cart.items.find(i => i.sku === sku);
  const items = old
    ? cart.items.map(i => (i === old ? { ...i, qty: i.qty + qty } : i))
    : [...cart.items, { sku, qty, ...product }];
  return { ...cart, items };
}

export const removeItem = (cart, sku) => ({ ...cart, items: cart.items.filter(i => i.sku !== sku) });

export const totalCents = cart => cart.items.reduce((sum, i) => sum + i.cents * i.qty, 0);
