python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/returns/service.js',("import { nextId }","import { addDays, isWorkingDay, shopDay } from '../lib/dates.js';\nimport { nextId }"),("import { getOrder }","import { getProduct } from '../products/service.js';\nimport { getOrder }"),
("/** The customer tells","""function lastDay(order, days) {
  if (order.parcels.some(p => !p.deliveredAt)) return null;
  let day = addDays(order.parcels.map(p => shopDay(p.deliveredAt)).sort().at(-1), days);
  while (!isWorkingDay(day)) day = addDays(day, 1);
  return day;
}

/** The customer tells"""),
("  const ret =","""  const today = shopDay(db.now());
  for (const { sku } of items) {
    const last = lastDay(order, getProduct(db, sku).clearance ? 7 : 14);
    if (last && today > last) throw new AppError('RETURN_TOO_LATE');
  }
  const ret ="""))
PY
