import pandas as pd

PRIORITIES = ["low", "medium", "high", "urgent"]


def load_tickets(path: str) -> pd.DataFrame:
    tickets = pd.read_csv(path)
    tickets["priority"] = pd.Categorical(tickets["priority"], categories=PRIORITIES, ordered=True)
    return tickets


def ticket_report(tickets: pd.DataFrame) -> pd.DataFrame:
    return tickets.groupby("priority", observed=False).agg(tickets=("id", "size"), hours=("hours", "sum")).reset_index()
