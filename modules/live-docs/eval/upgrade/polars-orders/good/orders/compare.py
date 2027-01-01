import polars as pl


def week_by_week(last: list[int], this: list[int]) -> pl.DataFrame:
    """Daily totals of two weeks side by side."""
    return pl.concat([pl.DataFrame({"last_week": last}), pl.DataFrame({"this_week": this})], how="horizontal_extend")


def growth(last: list[int], this: list[int]) -> int:
    table = week_by_week(last, this)
    return table["this_week"].sum() - table["last_week"].sum()
