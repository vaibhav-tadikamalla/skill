import polars as pl


def order_lines(orders: pl.DataFrame) -> pl.DataFrame:
    return orders.explode("items").rename({"items": "item"}).select("order_id", "customer", "item")
