from datetime import date

from dateutil.relativedelta import relativedelta


def next_checkup(last: date, months: int = 6) -> date:
    return last + relativedelta(months=months)
