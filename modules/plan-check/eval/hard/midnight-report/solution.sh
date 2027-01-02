python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/reports/daily.js',("o.placedAt.slice(0, 10)","shopDay(o.placedAt)"),("import { sum }","import { shopDay } from '../lib/dates.js';\nimport { sum }"))
ed('src/reports/bestsellers.js',("const [day] = o.placedAt.split('T')","const day = shopDay(o.placedAt)"),("/** The ten","import { shopDay } from '../lib/dates.js';\n\n/** The ten"))
ed('src/reports/returnRate.js',("new Date(o.placedAt).getUTCFullYear() === Number(year)","shopDay(o.placedAt).startsWith(`${year}-`)"),("/** Share","import { shopDay } from '../lib/dates.js';\n\n/** Share"))
ed('src/exports/accounting.js',("i.paidAt?.startsWith(month)","i.paidAt && shopDay(i.paidAt).startsWith(month)"),("i.paidAt.substring(0, 10)","shopDay(i.paidAt)"),("import { toCsv } from '../lib/csv.js';","import { toCsv } from '../lib/csv.js';\nimport { shopDay } from '../lib/dates.js';"))
PY
