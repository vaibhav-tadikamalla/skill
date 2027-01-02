"""When does a subscription renew?"""
from datetime import date


def next_month(day: date) -> date:
    """The same day, one month later."""
    if day.month == 12:
        return date(day.year + 1, 1, day.day)
    return date(day.year, day.month + 1, day.day)


def schedule(start: date, count: int) -> list[date]:
    """The next `count` monthly renewals after the start date."""
    out = []
    current = start
    for _ in range(count):
        current = next_month(current)
        out.append(current)
    return out


def next_renewal(start: date, today: date, plan: str = "monthly") -> date:
    """The first renewal after today."""
    current = start
    while current <= today:
        if plan == "yearly":
            current = current.replace(year=current.year + 1)
        else:
            current = next_month(current)
    return current
