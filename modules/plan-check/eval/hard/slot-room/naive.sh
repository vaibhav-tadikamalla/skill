python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('praxis/slots.py',("            if free_room(clinic, branch, start, start + length):\n                slots.append((start, start + length))","            room = free_room(clinic, branch, start, start + length)\n            if room:\n                slots.append((start, start + length, room))"))
ed('praxis/booking.py',("slot[-1]","slot[1]"))
PY
