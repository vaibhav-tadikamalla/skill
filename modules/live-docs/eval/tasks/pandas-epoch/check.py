import pandas as pd
from events import add_epoch_ms

df = pd.DataFrame({"id": [1, 2, 3], "time": ["2024-03-01 12:30:00", "1970-01-01 00:00:01", "2031-12-31 23:59:59"]})
out = add_epoch_ms(df)
assert "epoch_ms" not in df.columns
assert out["epoch_ms"].dtype == "int64", out["epoch_ms"].dtype
assert out["epoch_ms"].tolist() == [1709296200000, 1000, 1956527999000], out["epoch_ms"].tolist()
