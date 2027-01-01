from tabulate import tabulate


def price_table(products: list[dict]) -> str:
    rows = [[p["name"], f'{p["price"]:.2f}', p["stock"]] for p in sorted(products, key=lambda p: p["price"])]
    return tabulate(rows, headers=["Name", "Price", "Stock"], tablefmt="github", disable_numparse=True)
