python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('praxis/cancelling.py',("    clinic.log","    days = (a.start.date() - clinic.now.date()).days\n    if by == 'patient' and days < 2:\n        a.late = True\n        a.charged_cents = min(a.fee_cents, max(1500, a.fee_cents // 2))\n    clinic.log"))
PY
