"""Making appointments."""
from datetime import timedelta

from praxis.errors import Refused
from praxis.hours import opening
from praxis.patients import get_patient
from praxis.slots import find_slots, free_room
from praxis.store import Appointment, next_id


def book(clinic, patient_id, branch, start, minutes=30, reason="", fee_cents=0):
    get_patient(clinic, patient_id)
    end = start + timedelta(minutes=minutes)
    if not any(start.time() >= a and end.time() <= b for a, b in opening(branch, start.date())):
        raise Refused("CLOSED")
    room = free_room(clinic, branch, start, end)
    if room is None:
        raise Refused("NO_ROOM")
    a = Appointment(next_id(clinic.appointments), patient_id, branch, room, start, minutes, reason, fee_cents)
    clinic.appointments.append(a)
    clinic.log.append(f"booked {a.id}")
    return a


def first_free(clinic, branch, day, minutes=30, days=60):
    """The next free slot from a day on, or None."""
    for n in range(days):
        slots = find_slots(clinic, branch, day + timedelta(days=n), minutes)
        if slots:
            return slots[0]
    return None


def longest_gap(clinic, branch, day):
    """How many minutes in a row are free, at most. The desk uses it to squeeze in long visits."""
    best, begin, before = 0, None, None
    for slot in find_slots(clinic, branch, day):
        if slot[0] != before:
            begin = slot[0]
        before = slot[-1]
        best = max(best, int((before - begin).total_seconds() // 60))
    return best


def get_appointment(clinic, appointment_id):
    for a in clinic.appointments:
        if a.id == appointment_id:
            return a
    raise Refused("NO_APPOINTMENT")
