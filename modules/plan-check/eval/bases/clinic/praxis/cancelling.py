"""Cancelling appointments. What it costs is in docs/cancelling.md."""
from praxis.booking import get_appointment
from praxis.errors import Refused


def cancel(clinic, appointment_id, by="patient"):
    a = get_appointment(clinic, appointment_id)
    if a.cancelled_at is not None or a.start <= clinic.now:
        raise Refused("TOO_LATE_TO_CANCEL")
    a.cancelled_at = clinic.now
    a.cancelled_by = by
    clinic.log.append(f"cancelled {a.id} by {by}")
    return a
