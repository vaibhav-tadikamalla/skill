"""Shared by the check.py files of the exam tasks on the meter project."""
from clinic_check import day, run  # noqa: F401

Y25, Y26 = day("2025-01-01"), day("2026-01-01")


def block(readings=(("1a", 100, 700), ("1b", 2000, 3600), ("2a", 50, 850)), tariff=None):
    """Three flats with tenants and a cellar. Readings at both ends of 2025; None means nobody could read it."""
    from heatbill.store import Flat, House, Reading, Tenancy
    h = House(tariff=tariff or {"base_cents": 12000, "low_kwh": 1000, "low_cents": 9, "high_cents": 12})
    h.flats = [Flat("1a", 50), Flat("1b", 80), Flat("2a", 70), Flat("K1", 20, heated=False)]
    h.tenancies = [Tenancy("1a", "Ida", "ida@example.com", day("2020-05-01")), Tenancy("1b", "Tom", "tom@example.com", day("2021-01-01")), Tenancy("2a", "Eva", "eva@example.com", day("2022-01-01"))]
    for flat, *values in readings:
        for d, kwh in zip((Y25, Y26), values):
            if kwh is not None:
                h.readings.append(Reading(len(h.readings) + 1, flat, d, kwh))
    return h


def refused(code, fn, *args):
    from heatbill.errors import Refused
    try:
        fn(*args)
    except Refused as e:
        return e.code == code
    return False
