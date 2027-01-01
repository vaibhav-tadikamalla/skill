from zz_harness import run
import io
from orders.store import orders_frame


def empty_orders():
    from orders.packing import item_counts, packing_list
    o = orders_frame([(1, "A", ["x"]), (2, "B", []), (3, "C", ["y", "z"])])
    assert packing_list(o).rows() == [(1, "A", "x"), (2, "B", None), (3, "C", "y"), (3, "C", "z")], packing_list(o).rows()
    assert item_counts(o) == {1: 1, 2: 0, 3: 2}, item_counts(o)


def catalogue_fields():
    from orders.prices import find, read_catalogue
    p = find(read_catalogue(io.BytesIO(b"sku,name,colour,supplier\nA1,Pen,blue,Nordic\n")), "A1")
    assert (p.sku, p.name, p.supplier) == ("A1", "Pen", "Nordic"), p


def short_week():
    from orders.compare import growth, week_by_week
    assert week_by_week([1, 2, 3], [4, 5]).rows() == [(1, 4), (2, 5), (3, None)]
    assert growth([1, 2, 3], [4, 5]) == 3


run({"empty_orders": empty_orders, "catalogue_fields": catalogue_fields, "short_week": short_week})
