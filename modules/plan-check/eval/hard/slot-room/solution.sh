python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('praxis/slots.py',("            if free_room(clinic, branch, start, start + length):\n                slots.append((start, start + length))","            room = free_room(clinic, branch, start, start + length)\n            if room:\n                slots.append((start, start + length, room))"),("as (start, end).","as (start, end, room)."))
ed('praxis/booking.py',("slot[-1]","slot[1]"))
ed('praxis/export/utilisation.py',("for start, end in","for start, end, _ in"))
ed('praxis/views/kiosk.py',("dict(find_slots(clinic, branch, clinic.now.date()))","{s: e for s, e, _ in find_slots(clinic, branch, clinic.now.date())}"))
ed('praxis/views/ical.py',("for t in slot)","for t in slot[:2])"))
ed('praxis/cli.py',("start, end = found","start, end = found[:2]"))
PY
