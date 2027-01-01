import { percentOf, sum } from '../lib/money.js';
import { getProduct } from '../products/service.js';
import { shippingCents } from '../shipping/rates.js';

const quantityDiscount = qty => qty >= 50 ? 10 : qty >= 10 ? 5 : 0;

/** Prices of an order that is about to be placed. See docs/pricing.md. */
export function priceOrder(db, items) {
  const lines = items.map(({ sku, qty }) => {
    const p = getProduct(db, sku), full = p.priceCents * qty;
    return { sku, name: p.name, qty, priceCents: p.priceCents, lineCents: full - percentOf(full, quantityDiscount(qty)) };
  });
  const goodsCents = sum(lines.map(l => l.lineCents));
  const shipping = shippingCents(goodsCents);
  return { lines, goodsCents, shippingCents: shipping, totalCents: goodsCents + shipping };
}
