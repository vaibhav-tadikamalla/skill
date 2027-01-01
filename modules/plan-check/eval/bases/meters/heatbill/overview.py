"""The year of a house on one screen."""
from heatbill.people import tenant_on, year_of
from heatbill.usage import usage


def overview(house, year):
    first, last = year_of(year)
    values = {f.id: usage(house, f.id, first, last) for f in house.flats if f.heated}
    lines = [f"Year {year}"]
    for flat, kwh in values.items():
        who = tenant_on(house, flat, last)
        lines.append(f"{flat:<6}{who.tenant if who else 'empty':<20}{kwh:>8}")
    lines.append(f"{'all':<26}{sum(values.values()):>8}")
    return "\n".join(lines)
