"""Bills for a year. See manual/tariff.md."""
from heatbill.errors import Refused
from heatbill.people import year_of
from heatbill.readings import reading_at
from heatbill.store import Bill, next_id
from heatbill.usage import usage


def period(tenancy, year):
    """The part of a year that belongs to a tenancy: first day, and the day after the last one."""
    first, end = year_of(year)
    first, end = max(first, tenancy.moved_in), min(end, tenancy.moved_out or end)
    if first >= end:
        raise Refused("NOT_A_TENANT")
    return first, end


def yearly_bill(house, tenancy, year):
    first, end = period(tenancy, year)
    kwh = usage(house, tenancy.flat, first, end)
    total = house.tariff["base_cents"] + kwh * house.tariff["low_cents"]
    used = [r.id for r in (reading_at(house, tenancy.flat, first), reading_at(house, tenancy.flat, end)) if r]
    bill = Bill(next_id(house.bills), tenancy.flat, tenancy.tenant, year, kwh, total, used)
    house.bills.append(bill)
    house.log.append(f"bill {bill.id}")
    return bill
