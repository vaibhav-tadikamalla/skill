import json

import pandas as pd


def customers_json(csv_path: str) -> str:
    df = pd.read_csv(csv_path)
    df["label"] = (df["name"] + " (" + df["city"] + ")").fillna(df["name"])
    return json.dumps(df.astype(object).where(df.notna(), None).to_dict("records"))
