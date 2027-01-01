from meters_check import Y25, Y26, block, run


def shared(cost=300000, empty=(), **kw):
    from heatbill.sharing import share
    h = block(**kw)
    h.tenancies = [t for t in h.tenancies if t.flat not in empty]
    return share(h, cost, Y25, Y26)


def by_area_and_by_meter():
    # 30% by 50, 80 and 70 m2; 70% by 600, 1600 and 800 kWh
    p = shared()
    return (p["1a"], p["1b"], p["2a"], p["owner"]) == (64500, 148000, 87500, 0)


def empty_flat_is_paid_by_the_owner():
    p = shared(empty=("2a",))
    return (p["1a"], p["1b"], p.get("2a", 0), p["owner"]) == (64500, 148000, 0, 87500)


def cellars_take_no_part():
    from heatbill.sharing import share
    from heatbill.store import Tenancy
    h = block((("1a", 100, 700), ("1b", 2000, 3600), ("2a", 50, 850), ("K1", 0, 500)))
    h.tenancies.append(Tenancy("K1", "Ida", "ida@example.com", Y25))
    p = share(h, 300000, Y25, Y26)
    return (p["1a"], p["1b"], p["2a"], p.get("K1", 0), p["owner"]) == (64500, 148000, 87500, 0, 0)


def rounded_down():
    # Exact: 21.5, 49.33 and 29.17 of 100 cents. Rounding the two halves on their own is accepted too.
    p = shared(cost=100)
    return p["1a"] in (20, 21) and p["1b"] in (48, 49) and p["2a"] in (28, 29) and sum(p.values()) == 100


def nothing_counted():
    p = shared(readings=(("1a", 5, 5), ("1b", 7, 7), ("2a", 9, 9)))
    return (p["1a"], p["1b"], p["2a"], p["owner"]) == (75000, 120000, 105000, 0)


run(by_area_and_by_meter=by_area_and_by_meter, empty_flat_is_paid_by_the_owner=empty_flat_is_paid_by_the_owner, cellars_take_no_part=cellars_take_no_part, rounded_down=rounded_down, nothing_counted=nothing_counted)
