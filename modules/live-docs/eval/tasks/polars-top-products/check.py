import polars as pl
from sales import top_products

df = pl.DataFrame({"category": ["b", "a", "a", "a", "b", "a"], "product": ["x", "p", "q", "r", "y", "p"], "amount": [1, 5, 9, 2, 7, 4]})
out = top_products(df, 2)
assert out.columns == ["category", "product", "total"], out.columns
assert out.rows() == [("a", "p", 9), ("a", "q", 9), ("b", "y", 7), ("b", "x", 1)], out.rows()
