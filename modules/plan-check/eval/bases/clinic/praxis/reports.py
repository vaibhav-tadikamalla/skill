"""Numbers for the yearly meeting."""
from collections import Counter


def missed_per_branch(clinic, year):
    return dict(Counter(a.branch for a in clinic.appointments if a.missed and a.start.year == year))


def charged_total(clinic, year):
    """What late cancellations brought in."""
    return sum(a.charged_cents for a in clinic.appointments if a.cancelled_at and a.cancelled_at.year == year)
