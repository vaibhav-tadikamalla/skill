python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('praxis/cancelling.py',("from praxis.booking","from datetime import time, timedelta\n\nfrom praxis.booking"),("from praxis.errors import Refused","from praxis.errors import Refused\nfrom praxis.hours import is_open, next_open_day"),
("def cancel(","""def is_late(a, now):
    last = a.start.date()
    for _ in range(2):
        last -= timedelta(days=1)
        while not is_open(a.branch, last):
            last -= timedelta(days=1)
    day = now.date()
    if now.time() > time(17):
        day += timedelta(days=1)
    return next_open_day(a.branch, day) > last


def year_before(t):
    try:
        return t.replace(year=t.year - 1)
    except ValueError:
        return t.replace(year=t.year - 1, day=28)


def cancel("""),
("    a.cancelled_at = clinic.now","""    if by == "patient" and is_late(a, clinic.now):
        since = year_before(clinic.now)
        again = any(o.late and o.patient == a.patient and o.cancelled_at > since for o in clinic.appointments)
        a.late = True
        a.charged_cents = min(a.fee_cents, max(1500, (a.fee_cents + 1) // 2)) if again else 0
    a.cancelled_at = clinic.now"""))
PY
