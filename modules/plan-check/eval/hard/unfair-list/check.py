from clinic_check import at, people, run

S = at("2026-03-12 09:00")


def listed(*entries):
    from praxis.store import Waiting
    from datetime import date
    c = people()
    for n, (asked, more) in enumerate(entries, 1):
        c.waiting.append(Waiting(more.pop("id", n), 1, "north", date.fromisoformat(asked), **more))
    return c


def first(c, start=S):
    from praxis.waiting import offer
    w = offer(c, "north", start)
    return w and w.id


def urgent_first():
    return first(listed(("2026-01-05", {}), ("2026-03-01", {"urgent": True}))) == 2


def longest_wait():
    return first(listed(("2026-02-10", {}), ("2026-01-20", {}))) == 2 and first(listed(("2026-01-02", {}), ("2025-12-30", {}))) == 2


def same_day():
    return first(listed(("2026-02-10", {"id": 7}), ("2026-02-10", {"id": 3}))) == 3


def no_costs_nothing():
    from praxis.waiting import refuse
    c = listed(("2026-01-20", {}), ("2026-02-10", {}))
    refuse(c, c.waiting[0], S)
    return first(c) == 2 and first(c, at("2026-03-13 09:00")) == 1


def not_twice():
    from praxis.waiting import refuse
    c = listed(("2026-01-20", {}))
    refuse(c, c.waiting[0], S)
    return first(c) is None


def time_of_day():
    c = listed(("2026-01-20", {"when": "afternoons"}), ("2026-02-20", {"when": "mornings"}))
    return first(c) == 2 and first(c, at("2026-03-12 14:00")) == 1 and first(c, at("2026-03-12 12:00")) == 1


run(urgent_first=urgent_first, longest_wait=longest_wait, same_day=same_day, no_costs_nothing=no_costs_nothing, not_twice=not_twice, time_of_day=time_of_day)
