import pandas as pd
from clean import clean_text

df = pd.DataFrame({"n": [1, 2, 3], "name": [" Ann ", None, "BOB"], "ok": [True, False, True], "city": ["Rome", " OSLO", "x "]})
out = clean_text(df)
assert out["name"][0] == "ann" and out["name"][2] == "bob" and pd.isna(out["name"][1]), out
assert out["city"].tolist() == ["rome", "oslo", "x"], out
assert out["n"].tolist() == [1, 2, 3] and out["n"].dtype == df["n"].dtype and out["ok"].dtype == bool
assert df["name"][0] == " Ann "
