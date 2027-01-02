from datetime import timedelta
from fractions import Fraction
from math import floor

from meters_check import block, day, run

T = {"base_cents": 12000, "low_kwh": 1000, "low_cents": 9, "high_cents": 12}


def total(first, until, kwh, year=2025, tariff=T):
    """The bill of a tenant who lived in 1a from a day until a day and used so much."""
    from heatbill.bills import yearly_bill
    from heatbill.store import Reading
    h = block((), tariff)
    t = h.tenancies[0]
    t.moved_in, t.moved_out = day(first), until and day(until)
    begin, end = max(t.moved_in, day(f"{year}-01-01")), min(t.moved_out or day("2099-01-01"), day(f"{year + 1}-01-01"))
    h.readings = [Reading(1, "1a", begin, 500), Reading(2, "1a", end, 500 + kwh)]
    return yearly_bill(h, t, year).total_cents


def want(days, kwh, of=365, tariff=T):
    low = min(kwh, tariff["low_kwh"] * days // of)
    base = Fraction(tariff["base_cents"] * days, of) if days >= 14 else 0
    return floor((base + low * tariff["low_cents"] + (kwh - low) * tariff["high_cents"]) * Fraction(107, 100) + Fraction(1, 2))


def whole_year():
    return total("2020-05-01", None, 600) == 18618 and total("2020-05-01", None, 1000) == want(365, 1000) and total("2020-05-01", None, 1500) == 28890


def part_of_a_year():
    return total("2025-07-01", None, 300) == want(184, 300) and total("2020-05-01", "2025-04-01", 200) == want(90, 200)


def smaller_limit():
    return total("2025-07-01", None, 900) == want(184, 900) and total("2025-03-10", "2025-11-21", 1100) == want(256, 1100)


def leap_year():
    return total("2024-07-01", None, 700, 2024) == want(184, 700, 366) and total("2020-05-01", None, 600, 2024) == 18618


def under_14_days():
    first = day("2025-03-01")
    return all(total("2025-03-01", str(first + timedelta(n)), 100) == want(n, 100) for n in (1, 13, 14, 15))


def half_up():
    return total("2020-05-01", None, 150, tariff={"base_cents": 0, "low_kwh": 1000, "low_cents": 1, "high_cents": 2}) == 161


run(whole_year=whole_year, part_of_a_year=part_of_a_year, smaller_limit=smaller_limit, leap_year=leap_year, under_14_days=under_14_days, half_up=half_up)
