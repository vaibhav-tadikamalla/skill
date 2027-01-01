import polars as pl


def packing_list(orders: pl.DataFrame) -> pl.DataFrame:
    """One row per item to pack. The warehouse works through it from top to bottom."""
    return orders.explode("items", empty_as_null=True).rename({"items": "item"}).select("order_id", "customer", "item")


def item_counts(orders: pl.DataFrame) -> dict[int, int]:
    counts = packing_list(orders).group_by("order_id", maintain_order=True).agg(pl.col("item").count())
    return dict(counts.iter_rows())
