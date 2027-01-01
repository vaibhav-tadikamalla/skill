from datetime import date, datetime

from dateutil import tz

from clinic.checkups import next_checkup
from clinic.hours import opening
from clinic.reminders import due, send_at


def test_send_at():
    assert send_at("boston", "2026-01-15 09:00") == datetime(2026, 1, 15, 14, tzinfo=tz.UTC)
    assert send_at("berlin", "2026-07-15 09:00") == datetime(2026, 7, 15, 7, tzinfo=tz.UTC)


def test_due():
    now = datetime(2026, 1, 15, 15, tzinfo=tz.UTC)
    assert due("boston", ["2026-01-15 09:00", "2026-01-15 11:00"], now) == ["2026-01-15 09:00"]


def test_hours():
    assert opening("berlin", 8, 17) == {"clinic": "berlin", "opens": "08:00:00", "closes": "17:00:00"}


def test_checkup():
    assert next_checkup(date(2026, 8, 31)) == date(2027, 2, 28)
