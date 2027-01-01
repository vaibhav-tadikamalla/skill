python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
for f in ('orders/service.js','orders/board.js','shipping/service.js','mail/templates.js','jobs/autoCancel.js'):
    ed('src/'+f,("open: '","confirmed: '") if 'board' in f or 'templates' in f else ("'open'","'confirmed'"))
ed('src/api/partner.js',("status: o.status","status: o.status === 'confirmed' ? 'open' : o.status"),("listOrders(db, { status })","listOrders(db, { status: status === 'open' ? 'confirmed' : status })"))
ed('src/migrations/index.js',("\n];","\n  // 3: the order status open became confirmed\n  db => { for (const o of db.orders) if (o.status === 'open') o.status = 'confirmed'; },\n];"))
PY
