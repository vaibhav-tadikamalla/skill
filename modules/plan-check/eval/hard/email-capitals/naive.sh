python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('praxis/accounts.py',('p.email == email), None)','p.email.lower() == email.lower()), None)'))
PY
