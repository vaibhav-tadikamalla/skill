python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/returns/service.js',("  const ret =","  const at = order.parcels.at(-1)?.deliveredAt;\n  if (at && Date.parse(db.now()) - Date.parse(at) > 14 * 86_400_000) throw new AppError('RETURN_TOO_LATE');\n  const ret ="))
PY
