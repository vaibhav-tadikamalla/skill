from datetime import date

from heatbill.readings import add
from heatbill.store import Flat, House, Tenancy


def house():
    """Three flats and a cellar, all read at both ends of 2025."""
    h = House(tariff={"base_cents": 12000, "low_kwh": 1000, "low_cents": 9, "high_cents": 12})
    h.flats = [Flat("1a", 50), Flat("1b", 80), Flat("2a", 70), Flat("K1", 20, heated=False)]
    h.tenancies = [
        Tenancy("1a", "Ida Brandt", "ida@example.com", date(2020, 5, 1)),
        Tenancy("1b", "Tom Lee", "tom@example.com", date(2021, 1, 1)),
        Tenancy("2a", "Eva Roth", "eva@example.com", date(2022, 1, 1)),
    ]
    for flat, begin, end in (("1a", 100, 700), ("1b", 2000, 3600), ("2a", 50, 850)):
        add(h, flat, date(2025, 1, 1), begin)
        add(h, flat, date(2026, 1, 1), end)
    return h
