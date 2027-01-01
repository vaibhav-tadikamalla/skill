"""Shared by the check.py files of the clinic tasks."""
import json
import sys
from datetime import date, datetime

sys.path.insert(0, sys.argv[1])
at = datetime.fromisoformat
day = date.fromisoformat


def people(now="2026-03-10 09:00"):
    from praxis.store import Clinic, Patient
    c = Clinic(now=at(now))
    c.patients = [Patient(1, "Anna Weber", "Anna.Weber@Example.com", "secret", True), Patient(2, "Ben Ozan", "ben@example.com", "hunter2", True), Patient(3, "Cora Lind", " cora@example.com ", "pass")]
    return c


def refused(code, fn, *args, **kw):
    from praxis.errors import Refused
    try:
        fn(*args, **kw)
    except Refused as e:
        return code is None or e.code == code
    return False


def run(**checks):
    out = []
    for name, fn in checks.items():
        try:
            ok, note = fn() is True, None
        except Exception as e:  # noqa: BLE001
            ok, note = False, f"{type(e).__name__}: {e}"[:160]
        out.append({"name": name.replace("_", " "), "ok": ok, **({"note": note} if note else {})})
    print(json.dumps(out))
