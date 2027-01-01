"""Letters. They wait in the outbox for the mail program."""


def send(clinic, email, text):
    clinic.outbox.append((email, text))


def unsubscribe(clinic, email):
    clinic.unsubscribed.append(email)


def newsletter(clinic, text):
    """Everybody who wants it and has not unsubscribed. Returns the number of letters."""
    people = [p for p in clinic.patients if p.newsletter and p.email not in clinic.unsubscribed]
    for p in people:
        send(clinic, p.email, text)
    return len(people)


def remind_tomorrow(clinic):
    """A short note to everybody who has an appointment tomorrow."""
    from datetime import timedelta

    day, count = (clinic.now + timedelta(days=1)).date(), 0
    for a in clinic.appointments:
        if a.start.date() == day and a.cancelled_at is None:
            p = next(p for p in clinic.patients if p.id == a.patient)
            send(clinic, p.email, f"Tomorrow at {a.start:%H:%M}, branch {a.branch}")
            count += 1
    return count
