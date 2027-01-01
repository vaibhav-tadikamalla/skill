import pandas as pd


def chart_points(sales: pd.DataFrame) -> list[list]:
    """[time, amount] pairs for the chart on the intranet page."""
    times = pd.to_datetime(sales["sold_at"]).astype("int64") // 10**6
    return [[int(t), float(a)] for t, a in zip(times, sales["amount"])]
