from praxis.export.table import day, money, table
from praxis.patients import code_for


def fees_csv(clinic, first, last):
    """Fees of the visits that took place."""
    rows = [
        (day(a.start), code_for(a.patient), a.branch, money(a.fee_cents))
        for a in sorted(clinic.appointments, key=lambda a: a.start)
        if first <= a.start.date() <= last and a.cancelled_at is None and not a.missed
    ]
    return table(("day", "patient", "branch", "fee"), rows)
