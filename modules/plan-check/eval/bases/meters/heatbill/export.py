"""Files for other programs."""
from heatbill.people import year_of
from heatbill.usage import usage


def lines(head, rows):
    return "".join(";".join(str(v) for v in row) + "\n" for row in (head, *rows))


def usage_csv(house, year):
    """For the energy adviser."""
    return lines(("flat", "area", "kwh"), [(f.id, f.area, usage(house, f.id, *year_of(year))) for f in house.flats if f.heated])


def readings_csv(house):
    """For the company that made the meters."""
    return lines(("flat", "day", "kwh"), [(r.flat, r.day.isoformat(), r.kwh) for r in sorted(house.readings, key=lambda r: (r.flat, r.day))])
