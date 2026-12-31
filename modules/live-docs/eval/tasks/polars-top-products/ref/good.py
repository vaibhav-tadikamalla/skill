import polars as pl


def top_products(sales: pl.DataFrame, n: int = 3) -> pl.DataFrame:
    return (
        sales.group_by("category", "product")
        .agg(pl.col("amount").sum().alias("total"))
        .sort(["category", "total", "product"], descending=[False, True, False])
        .group_by("category", maintain_order=True)
        .head(n)
        .select("category", "product", "total")
    )
