import polars as pl


def order_summary(path: str) -> pl.DataFrame:
    it = pl.col("items")
    return (
        pl.read_ndjson(path)
        .with_columns(item_count=it.list.len())
        .explode("items", empty_as_null=True)
        .unnest("items")
        .group_by("order_id", "customer", "item_count")
        .agg(total=(pl.col("quantity") * pl.col("price")).sum())
        .select("order_id", "customer", "item_count", "total")
        .sort("order_id")
    )
