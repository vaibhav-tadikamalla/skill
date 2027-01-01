import polars as pl


def order_summary(path: str) -> pl.DataFrame:
    return (
        pl.read_ndjson(path)
        .explode("items")
        .unnest("items")
        .group_by("order_id", "customer")
        .agg(item_count=pl.col("sku").count(), total=(pl.col("quantity") * pl.col("price")).sum())
        .sort("order_id")
    )
