python3 - <<'PY'
f='heatbill/bills.py';s=open(f).read()
s=s.replace('''    total = house.tariff["base_cents"] + kwh * house.tariff["low_cents"]
''','''    total = price(house.tariff, (end - first).days, (date(year + 1, 1, 1) - date(year, 1, 1)).days, kwh)
''').replace('def yearly_bill','''def price(tariff, days, of, kwh):
    """Whole cents, with VAT. Counted in parts of a cent until the last line."""
    low = min(kwh, tariff["low_kwh"] * days // of)
    base = tariff["base_cents"] * days if days >= 14 else 0
    parts = base + (low * tariff["low_cents"] + (kwh - low) * tariff["high_cents"]) * of
    return (parts * 107 * 2 + 100 * of) // (200 * of)


def yearly_bill''').replace('from heatbill.errors','from datetime import date\n\nfrom heatbill.errors',1)
open(f,'w').write(s)
PY
