"""Meter readings. See manual/readings.md."""
from heatbill.errors import Refused
from heatbill.store import Reading, next_id


def add(house, flat, day, kwh):
    if not any(f.id == flat for f in house.flats):
        raise Refused("NO_FLAT")
    for r in house.readings:
        if r.flat == flat and (r.day == day or (r.day < day and r.kwh > kwh) or (r.day > day and r.kwh < kwh)):
            raise Refused("DOES_NOT_FIT")
    r = Reading(next_id(house.readings), flat, day, kwh)
    house.readings.append(r)
    house.log.append(f"reading {r.id}")
    return r


def reading_at(house, flat, day):
    """The last reading up to and including a day, or None."""
    return max((r for r in house.readings if r.flat == flat and r.day <= day), key=lambda r: r.day, default=None)


def history(house, flat):
    """All readings of a flat as lines for the screen, oldest first."""
    return [f"{r.day:%d.%m.%Y} {r.kwh}" for r in sorted(house.readings, key=lambda r: r.day) if r.flat == flat]
