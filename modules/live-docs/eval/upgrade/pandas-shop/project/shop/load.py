import pandas as pd

SIZES = ["S", "M", "L", "XL"]


def load_sales(path) -> pd.DataFrame:
    sales = pd.read_csv(path)
    sales["size"] = pd.Categorical(sales["size"], categories=SIZES, ordered=True)
    return sales
