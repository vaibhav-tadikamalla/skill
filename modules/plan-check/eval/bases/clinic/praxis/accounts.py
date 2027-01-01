"""Accounts of patients. See docs/accounts.md."""
from praxis.errors import Refused
from praxis.store import Patient, next_id


def find_by_email(clinic, email):
    return next((p for p in clinic.patients if p.email == email), None)


def register(clinic, name, email, password):
    if "@" not in email:
        raise Refused("BAD_EMAIL")
    if find_by_email(clinic, email):
        raise Refused("EMAIL_IN_USE")
    p = Patient(next_id(clinic.patients), name, email, password)
    clinic.patients.append(p)
    return p


def login(clinic, email, password):
    p = find_by_email(clinic, email)
    if p is None or p.password != password:
        raise Refused("WRONG_LOGIN")
    return p


def change_email(clinic, patient, email):
    if any(p.email == email for p in clinic.patients if p is not patient):
        raise Refused("EMAIL_IN_USE")
    patient.email = email
