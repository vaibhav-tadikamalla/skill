"""Letters about strange numbers."""
from heatbill.people import tenant_on, year_of
from heatbill.usage import usage

LOW = 50


def warn_low_use(house, year):
    """A letter to tenants whose meter has hardly moved: it may be broken. Returns the flats."""
    first, last = year_of(year)
    flats = []
    for f in house.flats:
        t = tenant_on(house, f.id, last)
        if f.heated and t and not usage(house, f.id, first, last) >= LOW:
            house.letters.append((t.email, "Your meter has hardly moved. Please let us have a look at it."))
            flats.append(f.id)
    return flats
