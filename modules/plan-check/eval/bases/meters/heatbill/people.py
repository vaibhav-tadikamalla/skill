from datetime import date


def tenant_on(house, flat, day):
    """The tenancy of a flat on a day, or None when it is empty."""
    for t in house.tenancies:
        if t.flat == flat and t.moved_in <= day and (t.moved_out is None or day < t.moved_out):
            return t
    return None


def year_of(year):
    return date(year, 1, 1), date(year + 1, 1, 1)
