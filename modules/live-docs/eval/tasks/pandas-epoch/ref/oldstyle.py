import pandas as pd


def add_epoch_ms(events: pd.DataFrame) -> pd.DataFrame:
    out = events.copy()
    out["epoch_ms"] = pd.to_datetime(out["time"]).astype("int64") // 10**6
    return out
