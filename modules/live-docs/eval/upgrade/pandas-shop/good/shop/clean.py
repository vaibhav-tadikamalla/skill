import pandas as pd


def tidy_text(frame: pd.DataFrame) -> pd.DataFrame:
    """Trim and lower-case every text column. Other columns stay as they are."""
    frame = frame.copy()
    for name in frame.columns:
        if pd.api.types.is_string_dtype(frame[name]):
            frame[name] = frame[name].str.strip().str.lower()
    return frame
