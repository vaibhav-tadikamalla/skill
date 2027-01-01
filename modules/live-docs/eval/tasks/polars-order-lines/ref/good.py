import polars as pl


def order_lines(orders: pl.DataFrame) -> pl.DataFrame:
    return orders.explode("items", empty_as_null=True).rename({"items": "item"}).select("order_id", "customer", "item")
