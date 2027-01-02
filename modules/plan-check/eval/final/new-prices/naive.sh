python3 - <<'PY'
f='heatbill/bills.py';s=open(f).read()
s=s.replace('''    total = house.tariff["base_cents"] + kwh * house.tariff["low_cents"]
''','''    t, days = house.tariff, (end - first).days
    low = min(kwh, t["low_kwh"])
    total = round((t["base_cents"] * days / 365 + low * t["low_cents"] + (kwh - low) * t["high_cents"]) * 1.07)
''')
open(f,'w').write(s)
PY
