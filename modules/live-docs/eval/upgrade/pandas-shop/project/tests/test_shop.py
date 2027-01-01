from pathlib import Path

from shop.charts import chart_points
from shop.clean import tidy_text
from shop.load import load_sales
from shop.summary import amount_per_size, best_day, mail_text

DATA = Path(__file__).parent.parent / "data" / "sales.csv"


def test_load():
    sales = load_sales(DATA)
    assert len(sales) == 4
    assert sales["amount"].sum() == 141.5


def test_tidy_keeps_numbers():
    sales = load_sales(DATA)
    assert tidy_text(sales)["amount"].tolist() == sales["amount"].tolist()


def test_chart_points():
    points = chart_points(load_sales(DATA))
    assert [amount for _, amount in points] == [19.5, 89.0, 21.0, 12.0]
    assert points == sorted(points)


def test_summary():
    sales = load_sales(DATA)
    assert amount_per_size(sales) == {"S": 19.5, "M": 89.0, "L": 21.0, "XL": 12.0}
    assert best_day(sales) == "2026-03-02"
    assert mail_text(sales).startswith("Best day: 2026-03-02")
