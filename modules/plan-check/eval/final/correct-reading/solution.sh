python3 - <<'PY'
f='heatbill/readings.py';s=open(f).read()
s=s.replace("def add(house","""def valid(house, flat=None):
    \"\"\"The readings that count: those that nobody has corrected.\"\"\"
    return [r for r in house.readings if r.replaced_by is None and flat in (None, r.flat)]


def add(house""",1)
s=s.replace("""    for r in house.readings:
        if r.flat == flat and (""","""    for r in valid(house, flat):
        if (""").replace("for r in house.readings if r.flat == flat and r.day <= day","for r in valid(house, flat) if r.day <= day").replace("sorted(house.readings, key=lambda r: r.day) if r.flat == flat]","sorted(valid(house, flat), key=lambda r: r.day)]")
s+='''

def correct(house, reading_id, kwh, reason):
    """Replaces a wrong reading. See manual/readings.md."""
    if not (reason or "").strip():
        raise Refused("NO_REASON")
    old = next((r for r in house.readings if r.id == reading_id), None)
    if old is None:
        raise Refused("NO_READING")
    if old.replaced_by is not None:
        raise Refused("ALREADY_REPLACED")
    for r in valid(house, old.flat):
        if (r.day < old.day and r.kwh > kwh) or (r.day > old.day and r.kwh < kwh):
            raise Refused("DOES_NOT_FIT")
    new = Reading(next_id(house.readings), old.flat, old.day, kwh, reason)
    house.readings.append(new)
    old.replaced_by = new.id
    for b in house.bills:
        if old.id in b.reading_ids:
            b.needs_review = True
    house.log.append(f"corrected {old.id} by {new.id}")
    return new
'''
open(f,'w').write(s)
f='heatbill/export.py';s=open(f).read()
s=s.replace("sorted(house.readings,","sorted(valid(house),").replace("from heatbill.usage","from heatbill.readings import valid\nfrom heatbill.usage")
open(f,'w').write(s)
PY
