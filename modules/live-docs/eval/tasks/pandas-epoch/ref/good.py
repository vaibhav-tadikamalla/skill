import pandas as pd


def add_epoch_ms(events: pd.DataFrame) -> pd.DataFrame:
    ms = pd.to_datetime(events["time"]).dt.as_unit("ms").astype("int64")
    return events.assign(epoch_ms=ms)
