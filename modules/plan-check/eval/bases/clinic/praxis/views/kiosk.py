"""The screen in the entrance hall: start -> end, for the next free times."""
from praxis.slots import find_slots

MAX = 5


def kiosk(clinic, branch):
    ends = dict(find_slots(clinic, branch, clinic.now.date()))
    return [{"from": f"{s:%H:%M}", "to": f"{ends[s]:%H:%M}"} for s in sorted(ends) if s > clinic.now][:MAX]
