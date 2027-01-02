python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/orders/service.js',("{ customerId, items }","{ customerId, items, coupon }"),("priceOrder(db, items)","priceOrder(db, items, coupon)"))
ed('src/orders/pricing.js',("import { percentOf, sum }","import { shopDay } from '../lib/dates.js';\nimport { AppError } from '../lib/errors.js';\nimport { percentOf, roundHalfUp, sum }"),
("priceOrder(db, items) {","priceOrder(db, items, code) {"),
("  const shipping = shippingCents(goodsCents);\n  return { lines, goodsCents, shippingCents: shipping, totalCents: goodsCents + shipping };","""  let couponCents = 0, coupon;
  if (code?.trim()) {
    coupon = db.coupons.find(c => c.code === code.trim().toUpperCase());
    if (!coupon) throw new AppError('COUPON_UNKNOWN');
    if (shopDay(db.now()) > coupon.lastDay) throw new AppError('COUPON_EXPIRED');
    if (goodsCents < coupon.minimum) throw new AppError('COUPON_MINIMUM');
    const reduced = sum(lines.filter(l => !getProduct(db, l.sku).fixedPrice).map(l => l.lineCents));
    couponCents = reduced - roundHalfUp(reduced * (100 - coupon.percent), 100);
  }
  const shipping = shippingCents(goodsCents - couponCents);
  return { lines, goodsCents, ...(coupon && { coupon: coupon.code, couponCents }), shippingCents: shipping, totalCents: goodsCents - couponCents + shipping };"""))
ed('src/invoices/service.js',("    shippingCents: order","    ...(order.coupon && { coupon: order.coupon, couponCents: order.couponCents }), shippingCents: order"))
ed('src/invoices/render.js',("row('Shipping'","...(i.coupon ? [row(`Coupon ${i.coupon}`, -i.couponCents)] : []), row('Shipping'"))
PY
