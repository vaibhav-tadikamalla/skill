from datetime import timedelta

from praxis.export.table import day, table
from praxis.hours import is_open
from praxis.slots import find_slots


def utilisation_csv(clinic, first, last):
    """Free half hours per day and branch."""
    rows, d = [], first
    while d <= last:
        for branch in sorted(clinic.rooms):
            if is_open(branch, d):
                free = sum((end - start).seconds // 1800 for start, end in find_slots(clinic, branch, d))
                rows.append((day(d), branch, free))
        d += timedelta(days=1)
    return table(("day", "branch", "free"), rows)
