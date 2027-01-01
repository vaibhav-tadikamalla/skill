"""Free times. See docs/calendar.md."""
from datetime import datetime, timedelta

from praxis.hours import opening

STEP = timedelta(minutes=30)


def busy(clinic, branch, room, start, end):
    return any(
        a.branch == branch and a.room == room and a.cancelled_at is None and a.start < end and start < a.start + timedelta(minutes=a.minutes)
        for a in clinic.appointments
    )


def free_room(clinic, branch, start, end):
    """The first free room by name, or None."""
    return next((r for r in sorted(clinic.rooms[branch]) if not busy(clinic, branch, r, start, end)), None)


def find_slots(clinic, branch, day, minutes=30):
    """All free slots of a day as (start, end)."""
    length, slots = timedelta(minutes=minutes), []
    for first, last in opening(branch, day):
        start, close = datetime.combine(day, first), datetime.combine(day, last)
        while start + length <= close:
            if free_room(clinic, branch, start, start + length):
                slots.append((start, start + length))
            start += STEP
    return slots
