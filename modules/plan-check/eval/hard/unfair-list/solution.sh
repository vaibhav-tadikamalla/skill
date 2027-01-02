python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('praxis/waiting.py',('w.urgent, f"{w.asked_on.day}.{w.asked_on.month}.{w.asked_on.year}"','not w.urgent, w.asked_on, w.id'),("start.hour <= 12","start.hour < 12"),("\n    entry.asked_on = clinic.now.date()",""),("and fits(w, start)]","and fits(w, start) and start.isoformat() not in w.refused]"))
PY
