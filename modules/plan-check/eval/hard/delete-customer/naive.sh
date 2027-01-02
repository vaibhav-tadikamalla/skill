python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/customers/service.js',("export function updateCustomer","export function deleteCustomer(db, id) {\n  const c = getCustomer(db, id);\n  c.deletedAt = db.now();\n  log(db, 'customer.deleted', id);\n  return null;\n}\n\nexport function updateCustomer"))
ed('src/api/app.js',("getCustomer, updateCustomer","deleteCustomer, getCustomer, updateCustomer"),("  ['GET', '/customers/:id/data'","  ['DELETE', '/customers/:id', (db, p) => deleteCustomer(db, p.id)],\n  ['GET', '/customers/:id/data'"))
PY
