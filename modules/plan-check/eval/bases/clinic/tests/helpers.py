from datetime import datetime

from praxis.store import Clinic, Patient


def clinic(now="2026-03-10 09:00"):
    c = Clinic(now=datetime.fromisoformat(now))
    c.patients = [
        Patient(1, "Anna Weber", "anna@example.com", "secret", newsletter=True),
        Patient(2, "Ben Ozan", "ben@example.com", "hunter2"),
        Patient(3, "Cora Lind", "cora@example.com", "pass", newsletter=True),
    ]
    return c


def at(text):
    return datetime.fromisoformat(text)
