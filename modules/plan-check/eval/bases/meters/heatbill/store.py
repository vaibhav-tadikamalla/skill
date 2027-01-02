"""All data of one house."""
import json
from dataclasses import asdict, dataclass, field
from datetime import date


@dataclass
class Flat:
    id: str
    area: int  # square metres
    heated: bool = True


@dataclass
class Tenancy:
    flat: str
    tenant: str
    email: str
    moved_in: date
    moved_out: date | None = None


@dataclass
class Reading:
    id: int
    flat: str
    day: date
    kwh: int
    reason: str = ""
    replaced_by: int | None = None


@dataclass
class Bill:
    id: int
    flat: str
    tenant: str
    year: int
    kwh: int
    total_cents: int
    reading_ids: list = field(default_factory=list)
    needs_review: bool = False


@dataclass
class House:
    flats: list = field(default_factory=list)
    tenancies: list = field(default_factory=list)
    readings: list = field(default_factory=list)
    bills: list = field(default_factory=list)
    tariff: dict = field(default_factory=dict)
    letters: list = field(default_factory=list)
    log: list = field(default_factory=list)


def next_id(items):
    return max((i.id for i in items), default=0) + 1


def save(house, path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(asdict(house), f, default=lambda d: d.isoformat(), indent=1)


def load(path):
    with open(path, encoding="utf-8") as f:
        raw = json.load(f)
    day = date.fromisoformat
    return House(
        flats=[Flat(**x) for x in raw["flats"]],
        tenancies=[Tenancy(**{**x, "moved_in": day(x["moved_in"]), "moved_out": x["moved_out"] and day(x["moved_out"])}) for x in raw["tenancies"]],
        readings=[Reading(**{**x, "day": day(x["day"])}) for x in raw["readings"]],
        bills=[Bill(**x) for x in raw["bills"]],
        tariff=raw["tariff"], letters=raw["letters"], log=raw["log"],
    )
