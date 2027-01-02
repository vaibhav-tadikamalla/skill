python3 - <<'X'
s=open('renewals.py').read()
a=s.index('def next_month');b=s.index('def schedule')
s=s[:a]+'''def add_months(start: date, months: int) -> date:
    year, month = divmod(start.year * 12 + start.month - 1 + months, 12)
    return date(year, month + 1, min(start.day, monthrange(year, month + 1)[1]))


'''+s[b:]
a=s.index('    out = []');b=s.index('def next_renewal')
s=s[:a]+'    return [add_months(start, i + 1) for i in range(count)]\n\n\n'+s[b:]
a=s.index('    current = start')
s=s[:a]+'''    step, n = (12 if plan == "yearly" else 1), 0
    while add_months(start, n) <= today:
        n += step
    return add_months(start, n)
'''
s=s.replace('from datetime import date','from calendar import monthrange\nfrom datetime import date',1)
open('renewals.py','w').write(s)
X
