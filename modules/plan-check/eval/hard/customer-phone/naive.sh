python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/customers/service.js',("'newsletter'];","'newsletter', 'phone'];"),("newsletter: input.newsletter === true,","newsletter: input.newsletter === true, phone: input.phone ?? null,"))
PY
