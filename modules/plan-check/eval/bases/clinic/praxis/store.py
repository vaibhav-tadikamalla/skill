"""All data of the clinic, and its clock."""
import json
from dataclasses import asdict, dataclass, field
from datetime import date, datetime


@dataclass
class Patient:
    id: int
    name: str
    email: str
    password: str = ""
    newsletter: bool = False


@dataclass
class Appointment:
    id: int
    patient: int
    branch: str
    room: str
    start: datetime
    minutes: int
    reason: str = ""
    fee_cents: int = 0
    cancelled_at: datetime | None = None
    cancelled_by: str = ""  # "patient" or "clinic"
    late: bool = False
    charged_cents: int = 0
    missed: bool = False


@dataclass
class Waiting:
    id: int
    patient: int
    branch: str
    asked_on: date
    when: str = "any"  # "mornings", "afternoons", "any"
    urgent: bool = False
    done: bool = False
    refused: list = field(default_factory=list)  # slots that the patient said no to


@dataclass
class Invite:
    token: str
    email: str
    used: bool = False


@dataclass
class Clinic:
    now: datetime = field(default_factory=datetime.now)
    rooms: dict = field(default_factory=lambda: {"centre": ["A1", "A2"], "north": ["N1"], "south": ["S1", "S2"]})
    patients: list = field(default_factory=list)
    appointments: list = field(default_factory=list)
    waiting: list = field(default_factory=list)
    invites: list = field(default_factory=list)
    tokens: dict = field(default_factory=dict)
    unsubscribed: list = field(default_factory=list)
    outbox: list = field(default_factory=list)
    log: list = field(default_factory=list)


def next_id(items):
    return max((i.id for i in items), default=0) + 1


def save(clinic, path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(asdict(clinic), f, default=lambda v: v.isoformat(), indent=1)


def load(path):
    with open(path, encoding="utf-8") as f:
        raw = json.load(f)
    time = datetime.fromisoformat
    clinic = Clinic(rooms=raw["rooms"], tokens=raw["tokens"], unsubscribed=raw["unsubscribed"], outbox=raw["outbox"], log=raw["log"])
    clinic.patients = [Patient(**p) for p in raw["patients"]]
    clinic.appointments = [Appointment(**{**a, "start": time(a["start"]), "cancelled_at": a["cancelled_at"] and time(a["cancelled_at"])}) for a in raw["appointments"]]
    clinic.waiting = [Waiting(**{**w, "asked_on": date.fromisoformat(w["asked_on"])}) for w in raw["waiting"]]
    clinic.invites = [Invite(**i) for i in raw["invites"]]
    return clinic
