from tabulate import tabulate


def price_table(products: list[dict]) -> str:
    # Wrong on purpose: tabulate reads "1.50" as a number and drops the zero.
    rows = [[p["name"], f'{p["price"]:.2f}', p["stock"]] for p in sorted(products, key=lambda p: p["price"])]
    return tabulate(rows, headers=["Name", "Price", "Stock"], tablefmt="github")
