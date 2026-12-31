"""Reminder mails, sent three days before each renewal."""
from datetime import date, timedelta

from renewals import next_renewal


def reminder_date(start: date, today: date, plan: str = "monthly") -> date:
    return next_renewal(start, today, plan) - timedelta(days=3)
