"""The printed sheet for the desk."""
from praxis.patients import get_patient
from praxis.slots import find_slots


def day_sheet(clinic, branch, day):
    lines = [f"{branch} {day:%d.%m.%Y}"]
    for a in sorted(clinic.appointments, key=lambda a: a.start):
        if a.branch == branch and a.start.date() == day and a.cancelled_at is None:
            lines.append(f"{a.start:%H:%M} {a.room} {get_patient(clinic, a.patient).name}")
    free = find_slots(clinic, branch, day)
    lines.append("free: " + (", ".join("{:%H:%M}-{:%H:%M}".format(*s) for s in free) or "-"))
    return "\n".join(lines)
