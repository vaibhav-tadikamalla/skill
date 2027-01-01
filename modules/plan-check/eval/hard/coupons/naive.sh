python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/orders/service.js',("{ customerId, items }","{ customerId, items, coupon }"),("priceOrder(db, items);","priceOrder(db, items);\n  if (coupon) {\n    const c = db.coupons.find(x => x.code === coupon.trim().toUpperCase());\n    if (!c) throw new AppError('COUPON_UNKNOWN');\n    if (prices.goodsCents < c.minimum) throw new AppError('COUPON_MINIMUM');\n    prices.coupon = c.code;\n    prices.couponCents = Math.round(prices.goodsCents * c.percent / 100);\n    prices.totalCents -= prices.couponCents;\n  }"))
PY
