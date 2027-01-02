"""How a flat does compared with the others."""
from heatbill.people import year_of
from heatbill.usage import usage


def average(house, year):
    """Average kWh per square metre of the heated flats, with one decimal."""
    rates = [usage(house, f.id, *year_of(year)) / f.area for f in house.flats if f.heated]
    return round(sum(rates) / len(rates), 1)


def ranking(house, year):
    """Flat ids, the most economical one first."""
    flats = [f for f in house.flats if f.heated]
    return [f.id for f in sorted(flats, key=lambda f: usage(house, f.id, *year_of(year)) / f.area)]
