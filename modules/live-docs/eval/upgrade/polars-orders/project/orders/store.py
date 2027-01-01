import polars as pl

SCHEMA = {"order_id": pl.Int64, "customer": pl.String, "items": pl.List(pl.String)}


def orders_frame(rows: list[tuple]) -> pl.DataFrame:
    return pl.DataFrame(rows, schema=SCHEMA, orient="row")
