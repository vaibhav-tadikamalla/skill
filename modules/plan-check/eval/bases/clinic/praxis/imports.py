"""Patient lists from other clinics."""
import csv
import io

from praxis.store import Patient, next_id


def import_patients(clinic, text):
    """Lines of name;email. People we already have are not added again. Returns the number of new ones."""
    known = {p.email for p in clinic.patients}
    new = 0
    for name, email in csv.reader(io.StringIO(text), delimiter=";"):
        if email in known:
            continue
        known.add(email)
        clinic.patients.append(Patient(next_id(clinic.patients), name, email))
        new += 1
    return new
