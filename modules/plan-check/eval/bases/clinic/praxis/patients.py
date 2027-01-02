import hashlib

from praxis.errors import Refused


def get_patient(clinic, patient_id):
    for p in clinic.patients:
        if p.id == patient_id:
            return p
    raise Refused("NO_PATIENT")


def code_for(patient_id):
    """Stands for a patient in files that leave the house."""
    return "P" + hashlib.sha256(f"praxis-{patient_id}".encode()).hexdigest()[:8]


def search(clinic, text):
    """For the desk: part of a name or of an address."""
    text = text.lower()
    return [p for p in clinic.patients if text in p.name.lower() or text in p.email.lower()]
