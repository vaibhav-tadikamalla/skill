from datetime import timedelta

from clinic_check import at, people, run


def cost(start, now, fee=6000, branch="centre", used=True, by="patient"):
    """(late, charged) for a patient who already had one late cancellation, unless used is False."""
    from praxis.booking import book
    from praxis.cancelling import cancel
    c = people("2026-02-02 09:00")
    if used:
        x = book(c, 1, "centre", at("2026-02-03 08:00"), fee_cents=6000)
        cancel(c, x.id)
        if (x.late, x.charged_cents) != (True, 0):
            raise ValueError("first late cancellation should be late and free")
    a = book(c, 1, branch, at(start), fee_cents=fee)
    c.now = at(now)
    cancel(c, a.id, by)
    return a.late, a.charged_cents


FREE, LATE = (False, 0), (True, 3000)


def second_working_day():
    return cost("2026-03-19 10:00", "2026-03-17 16:00") == FREE and cost("2026-03-19 10:00", "2026-03-18 09:00") == LATE


def weekend():
    return cost("2026-03-16 10:00", "2026-03-12 09:00") == FREE and cost("2026-03-16 10:00", "2026-03-13 09:00") == LATE


def saturday_in_the_north():
    return cost("2026-03-16 10:00", "2026-03-13 09:00", branch="north") == FREE and cost("2026-03-16 10:00", "2026-03-14 09:00", branch="north") == LATE


def easter():
    return cost("2026-04-07 10:00", "2026-04-01 09:00") == FREE and cost("2026-04-07 10:00", "2026-04-02 09:00") == LATE


def after_closing_time():
    return cost("2026-03-19 10:00", "2026-03-17 17:30") == LATE and cost("2026-03-19 10:00", "2026-03-16 20:00") == FREE and cost("2026-03-16 10:00", "2026-03-12 18:00") == LATE


def on_a_closed_day():
    return cost("2026-03-18 10:00", "2026-03-15 12:00") == FREE and cost("2026-03-17 10:00", "2026-03-14 12:00") == LATE and cost("2026-03-17 10:00", "2026-03-13 12:00") == FREE


def amount():
    got = [cost("2026-03-19 10:00", "2026-03-18 09:00", fee)[1] for fee in (4551, 4550, 2000, 1000, 0, 3000)]
    return got == [2276, 2275, 1500, 1000, 0, 1500]


def clinic_cancels():
    return cost("2026-03-19 10:00", "2026-03-18 09:00", by="clinic") == FREE


def first_one_is_free():
    return cost("2026-03-19 10:00", "2026-03-18 09:00", used=False) == (True, 0)


def early_ones_do_not_use_it_up():
    from praxis.booking import book
    from praxis.cancelling import cancel
    c = people("2026-03-02 09:00")
    a, b, d = (book(c, 1, "centre", at(f"2026-03-{n} 10:00"), fee_cents=6000) for n in (18, 19, 20))
    x = book(c, 2, "centre", at("2026-03-19 11:00"), fee_cents=6000)
    cancel(c, a.id)
    c.now = at("2026-03-18 09:00")
    cancel(c, x.id)
    cancel(c, b.id)
    c.now = at("2026-03-19 09:00")
    cancel(c, d.id)
    return [(v.late, v.charged_cents) for v in (a, x, b, d)] == [(False, 0), (True, 0), (True, 0), (True, 3000)]


def twelve_months():
    from praxis.booking import book
    from praxis.cancelling import cancel
    out = []
    for now, start in (("2027-02-01 09:00", "2027-02-02 10:00"), ("2027-02-09 09:00", "2027-02-10 10:00")):
        c = people("2026-02-02 09:00")
        cancel(c, book(c, 1, "centre", at("2026-02-03 08:00"), fee_cents=6000).id)
        a = book(c, 1, "centre", at(start), fee_cents=6000)
        c.now = at(now)
        cancel(c, a.id)
        out.append((a.late, a.charged_cents))
    return out == [(True, 3000), (True, 0)]


run(second_working_day=second_working_day, weekend=weekend, saturday_in_the_north=saturday_in_the_north, easter=easter, after_closing_time=after_closing_time, on_a_closed_day=on_a_closed_day, amount=amount, clinic_cancels=clinic_cancels, first_one_is_free=first_one_is_free, early_ones_do_not_use_it_up=early_ones_do_not_use_it_up, twelve_months=twelve_months)
