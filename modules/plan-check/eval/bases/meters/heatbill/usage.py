"""What a flat has used."""
from heatbill.readings import reading_at


def usage(house, flat, first, last):
    """kWh between two days. 0 if one of the two readings is missing."""
    begin, end = reading_at(house, flat, first), reading_at(house, flat, last)
    if begin is None or end is None:
        return 0
    return end.kwh - begin.kwh
