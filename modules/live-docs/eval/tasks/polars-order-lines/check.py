import polars as pl
from report import order_lines

df = pl.DataFrame({"order_id": [1, 2, 3, 4], "customer": ["a", "b", "c", "d"], "items": [["x", "y"], [], ["z"], None]},
                  schema={"order_id": pl.Int64, "customer": pl.String, "items": pl.List(pl.String)})
out = order_lines(df)
assert out.columns == ["order_id", "customer", "item"], out.columns
assert out.rows() == [(1, "a", "x"), (1, "a", "y"), (2, "b", None), (3, "c", "z"), (4, "d", None)], out.rows()
