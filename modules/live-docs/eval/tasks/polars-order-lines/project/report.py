import polars as pl


def order_lines(orders: pl.DataFrame) -> pl.DataFrame:
    """One row per ordered item."""
    raise NotImplementedError
