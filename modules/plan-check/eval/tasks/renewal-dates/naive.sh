python3 - <<'X'
s=open('renewals.py').read()
s=s.replace("from datetime import date","from calendar import monthrange\nfrom datetime import date",1)
s=s.replace("return date(day.year, day.month + 1, day.day)","return date(day.year, day.month + 1, min(day.day, monthrange(day.year, day.month + 1)[1]))")
open('renewals.py','w').write(s)
X
