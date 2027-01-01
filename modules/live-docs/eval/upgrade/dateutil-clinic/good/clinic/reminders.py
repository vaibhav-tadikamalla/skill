from datetime import datetime

from dateutil import tz
from dateutil.parser import parse

from clinic.zones import zone


def send_at(clinic: str, local: str) -> datetime:
    """When the mail server (UTC) has to send a reminder planned in clinic time."""
    when = parse(local).replace(tzinfo=zone(clinic))
    if not tz.datetime_exists(when):
        when = when.replace(fold=1)  # the offset after the clock change, as dateutil 2 did
    return when.astimezone(tz.UTC)


def due(clinic: str, planned: list[str], now: datetime) -> list[str]:
    return [local for local in planned if send_at(clinic, local) <= now]
