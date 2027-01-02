python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
for f in ('orders/service.js','orders/board.js','shipping/service.js','mail/templates.js','jobs/autoCancel.js'):
    ed('src/'+f,("open: '","confirmed: '") if 'board' in f or 'templates' in f else ("'open'","'confirmed'"))
PY
