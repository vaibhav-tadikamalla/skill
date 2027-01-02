"""The letter that goes with the new year."""
from heatbill.people import tenant_on, year_of
from heatbill.usage import usage


def new_year_letters(house, year):
    """Tells every tenant what the flat has used. Returns the number of letters."""
    count = 0
    for f in house.flats:
        t = tenant_on(house, f.id, year_of(year)[1])
        if t and f.heated:
            house.letters.append((t.email, f"Hello {t.tenant}, your flat used {usage(house, f.id, *year_of(year))} kWh in {year}."))
            count += 1
    return count
