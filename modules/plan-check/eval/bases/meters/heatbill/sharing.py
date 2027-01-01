"""Sharing the cost of the heating. See manual/sharing.md."""
from heatbill.people import tenant_on
from heatbill.usage import usage


def share(house, cost_cents, first, last):
    """Who pays how many cents: {flat id: cents, "owner": cents}."""
    flats = [f for f in house.flats if tenant_on(house, f.id, last)]
    used = {f.id: usage(house, f.id, first, last) for f in flats}
    total = sum(used.values()) or 1
    fixed = cost_cents * 50 // 100
    parts = {f.id: round(fixed / len(flats) + (cost_cents - fixed) * used[f.id] / total) for f in flats}
    parts["owner"] = cost_cents - sum(parts.values())
    return parts
