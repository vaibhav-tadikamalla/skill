python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/jobs/reminders.js',('addDays(last, 2)','addDays(last, i.reminders.length ? 14 : 10)'),('if (i.paidAt ||','if (i.paidAt || i.reminders.length >= 3 ||'))
PY
