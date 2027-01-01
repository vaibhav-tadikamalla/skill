from zz_harness import run
import io
import pandas as pd

CSV = "sold_at,product,city,size,amount\n2026-04-01 08:00:00, Cap ,OSLO,M,10\n2026-04-02 08:00:00,Jacket,Bergen ,M,30.5\n"


def sales():
    from shop.load import load_sales
    return load_sales(io.StringIO(CSV))


def text():
    from shop.clean import tidy_text
    out = tidy_text(sales())
    assert out["product"].tolist() == ["cap", "jacket"] and out["city"].tolist() == ["oslo", "bergen"], out.to_dict("list")
    assert out["amount"].tolist() == [10, 30.5]


def chart_time():
    from shop.charts import chart_points
    got = chart_points(sales())
    assert got == [[1775030400000, 10.0], [1775116800000, 30.5]], got


def empty_sizes():
    from shop.summary import amount_per_size, mail_text
    got = amount_per_size(sales())
    assert got == {"S": 0, "M": 40.5, "L": 0, "XL": 0}, got
    assert mail_text(sales()) == "Best day: 2026-04-02\nS: 0.00\nM: 40.50\nL: 0.00\nXL: 0.00"


run({"text": text, "chart_time": chart_time, "empty_sizes": empty_sizes})
