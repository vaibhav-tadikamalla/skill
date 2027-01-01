python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('heatbill/usage.py',('        return 0\n','        return None\n'),('0 if one','None if one'))
ed('heatbill/bills.py',('    total =','    if kwh is None:\n        raise Refused("NO_READING")\n    total ='))
ed('heatbill/overview.py',("{kwh:>8}","{'-' if kwh is None else kwh:>8}"),("sum(values.values())","sum(v for v in values.values() if v is not None)"))
ed('heatbill/compare.py',("""    rates = [usage(house, f.id, *year_of(year)) / f.area for f in house.flats if f.heated]
    return round(sum(rates) / len(rates), 1)""","""    rates = known_rates(house, year).values()
    return round(sum(rates) / len(rates), 1) if rates else None"""),("""    flats = [f for f in house.flats if f.heated]
    return [f.id for f in sorted(flats, key=lambda f: usage(house, f.id, *year_of(year)) / f.area)]""","""    rates = known_rates(house, year)
    return sorted(rates, key=rates.get)"""),("def average","""def known_rates(house, year):
    used = [(f, usage(house, f.id, *year_of(year))) for f in house.flats if f.heated]
    return {f.id: kwh / f.area for f, kwh in used if kwh is not None}


def average"""))
ed('heatbill/warnings.py',("        if f.heated and t and not usage(house, f.id, first, last) >= LOW:","        kwh = usage(house, f.id, first, last)\n        if f.heated and t and kwh is not None and kwh < LOW:"))
ed('heatbill/letters.py',("            house.letters","            kwh = usage(house, f.id, *year_of(year))\n            house.letters"),("{usage(house, f.id, *year_of(year))}","{'-' if kwh is None else kwh}"))
ed('heatbill/export.py',("    return lines((\"flat\", \"area\"","    def cell(v):\n        return \"\" if v is None else v\n\n    return lines((\"flat\", \"area\""),("usage(house, f.id, *year_of(year)))","cell(usage(house, f.id, *year_of(year))))"))
ed('heatbill/sharing.py',("usage(house, f.id, first, last) for","usage(house, f.id, first, last) or 0 for"))
PY
