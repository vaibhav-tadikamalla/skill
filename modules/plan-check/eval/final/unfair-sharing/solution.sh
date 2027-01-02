cat > heatbill/sharing.py <<'PY'
"""Sharing the cost of the heating. See manual/sharing.md."""
from heatbill.people import tenant_on
from heatbill.usage import usage


def share(house, cost_cents, first, last):
    """Who pays how many cents: {flat id: cents, "owner": cents}."""
    flats = [f for f in house.flats if f.heated]
    used = {f.id: usage(house, f.id, first, last) for f in flats}
    area, total = sum(f.area for f in flats), sum(used.values())
    parts = {}
    for f in flats:
        if tenant_on(house, f.id, last):
            parts[f.id] = cost_cents * (30 * f.area * total + 70 * used[f.id] * area) // (100 * area * total) if total else cost_cents * f.area // area
    parts["owner"] = cost_cents - sum(parts.values())
    return parts
PY
