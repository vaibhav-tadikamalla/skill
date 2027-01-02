python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/reports/daily.js',("o.placedAt.slice(0, 10)","shopDay(o.placedAt)"),("import { sum }","import { shopDay } from '../lib/dates.js';\nimport { sum }"))
PY
