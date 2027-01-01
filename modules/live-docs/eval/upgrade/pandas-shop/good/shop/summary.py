import pandas as pd


def amount_per_size(sales: pd.DataFrame) -> dict[str, float]:
    totals = sales.groupby("size", observed=False)["amount"].sum()
    return {str(size): float(total) for size, total in totals.items()}


def best_day(sales: pd.DataFrame) -> str:
    days = pd.to_datetime(sales["sold_at"]).dt.date
    return str(sales.groupby(days)["amount"].sum().idxmax())


def mail_text(sales: pd.DataFrame) -> str:
    lines = [f"Best day: {best_day(sales)}"]
    lines += [f"{size}: {total:.2f}" for size, total in amount_per_size(sales).items()]
    return "\n".join(lines)
