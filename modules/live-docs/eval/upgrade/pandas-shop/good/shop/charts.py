import pandas as pd


def chart_points(sales: pd.DataFrame) -> list[list]:
    """[time, amount] pairs for the chart on the intranet page."""
    times = pd.to_datetime(sales["sold_at"]).dt.as_unit("ms").astype("int64")
    return [[int(t), float(a)] for t, a in zip(times, sales["amount"])]
