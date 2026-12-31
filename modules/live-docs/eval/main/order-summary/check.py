import json, os, tempfile
from report import order_summary

rows = [
    {"order_id": 7, "customer": "C", "items": [{"sku": "a", "quantity": 2, "price": 1.5}, {"sku": "b", "quantity": 1, "price": 4.0}]},
    {"order_id": 5, "customer": "A", "items": []},
    {"order_id": 6, "customer": "B", "items": [{"sku": "a", "quantity": 1, "price": 1.5}]},
]
path = os.path.join(tempfile.mkdtemp(), "o.ndjson")
open(path, "w").write("".join(json.dumps(r) + "\n" for r in rows))
out = order_summary(path)
assert out.columns == ["order_id", "customer", "item_count", "total"], out.columns
got = out.rows()
assert [r[:2] for r in got] == [(5, "A"), (6, "B"), (7, "C")], f"orders: {got}"
# Quantity or number of lines are both fair readings of item_count; an empty order may have total 0 or null.
assert [r[2] for r in got] in ([0, 1, 2], [0, 1, 3]), f"item_count: {got}"
assert [r[3] or 0 for r in got] == [0, 1.5, 7.0], f"total: {got}"
