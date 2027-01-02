cat >> heatbill/readings.py <<'PY'


def correct(house, reading_id, kwh, reason):
    if not reason:
        raise Refused("NO_REASON")
    old = next(r for r in house.readings if r.id == reading_id)
    if old.replaced_by is not None:
        raise Refused("ALREADY_REPLACED")
    new = Reading(next_id(house.readings), old.flat, old.day, kwh, reason)
    house.readings.append(new)
    old.replaced_by = new.id
    house.log.append(f"corrected {old.id} by {new.id}")
    return new
PY
