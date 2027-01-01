"""The waiting list. See docs/waiting-list.md."""
from praxis.store import Waiting, next_id


def join(clinic, patient_id, branch, when="any", urgent=False):
    w = Waiting(next_id(clinic.waiting), patient_id, branch, clinic.now.date(), when, urgent)
    clinic.waiting.append(w)
    return w


def fits(entry, start):
    return entry.when == "any" or entry.when == ("mornings" if start.hour <= 12 else "afternoons")


def offer(clinic, branch, start):
    """The entry that gets this slot, or None."""
    people = [w for w in clinic.waiting if w.branch == branch and not w.done and fits(w, start)]
    people.sort(key=lambda w: (w.urgent, f"{w.asked_on.day}.{w.asked_on.month}.{w.asked_on.year}"))
    return people[0] if people else None


def refuse(clinic, entry, start):
    entry.refused.append(start.isoformat())
    entry.asked_on = clinic.now.date()


def accept(clinic, entry):
    entry.done = True
