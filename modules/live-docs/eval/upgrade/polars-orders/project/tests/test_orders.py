import io

from orders.compare import growth, week_by_week
from orders.packing import item_counts, packing_list
from orders.prices import find, read_catalogue
from orders.store import orders_frame

ORDERS = orders_frame([(1, "Mira", ["pen", "cup"]), (2, "Jonas", ["lamp"])])


def test_packing_list():
    assert packing_list(ORDERS).rows() == [(1, "Mira", "pen"), (1, "Mira", "cup"), (2, "Jonas", "lamp")]


def test_item_counts():
    assert item_counts(ORDERS) == {1: 2, 2: 1}


def test_catalogue():
    text = b"sku,name,colour,supplier\nA1,Pen,blue,Nordic\nB2,Cup,white,Hansa\n"
    prices = read_catalogue(io.BytesIO(text))
    assert len(prices) == 2
    assert find(prices, "B2").sku == "B2"
    assert find(prices, "C3") is None


def test_weeks():
    assert week_by_week([1, 2], [3, 4]).shape == (2, 2)
    assert growth([1, 2], [3, 4]) == 4
