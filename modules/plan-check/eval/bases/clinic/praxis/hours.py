"""When the branches are open. See docs/calendar.md."""
from datetime import date, time, timedelta

HOLIDAYS = {date(2026, 1, 1), date(2026, 4, 3), date(2026, 4, 6), date(2026, 5, 1), date(2026, 5, 14), date(2026, 5, 25), date(2026, 12, 25), date(2027, 1, 1)}
MORNING = (time(8), time(12))
AFTERNOON = (time(13), time(17))


def opening(branch, day):
    """The opening times of a day as a list of (from, to). Empty when closed."""
    if day in HOLIDAYS or day.weekday() == 6:
        return []
    if day.weekday() == 5:
        return [MORNING] if branch == "north" else []
    return [MORNING, AFTERNOON]


def is_open(branch, day):
    return bool(opening(branch, day))


def next_open_day(branch, day):
    """The day itself, or the next one on which the branch is open."""
    while not is_open(branch, day):
        day += timedelta(days=1)
    return day
