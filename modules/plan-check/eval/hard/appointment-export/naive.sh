python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
open('praxis/export/appointments.py','w').write("""from praxis.export.table import day, money, table
from praxis.patients import get_patient


def appointments_csv(clinic, first, last):
    rows = [(day(a.start), a.start.strftime('%H:%M'), get_patient(clinic, a.patient).name, a.branch, a.room, a.minutes, money(a.fee_cents), 'yes' if a.cancelled_at else 'no')
            for a in sorted(clinic.appointments, key=lambda a: a.start) if first <= a.start.date() <= last]
    return table(('day', 'time', 'patient', 'branch', 'room', 'minutes', 'fee', 'cancelled'), rows)
""")
ed('praxis/export/__init__.py',('EXPORTS = {','EXPORTS = {"appointments": appointments_csv, '),("from praxis.export.fees","from praxis.export.appointments import appointments_csv\nfrom praxis.export.fees"))
PY
