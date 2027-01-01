from table import price_table

out = price_table([{"name": "Lamp", "price": 20, "stock": 3}, {"name": "Pen", "price": 1.5, "stock": 40}, {"name": "Cup", "price": 7.25, "stock": 0}])
lines = [[c.strip() for c in l.strip().strip("|").split("|")] for l in out.strip().splitlines()]
assert lines[0] == ["Name", "Price", "Stock"], lines[0]
assert set("".join(lines[1])) <= set("-:"), lines[1]
assert lines[2:] == [["Pen", "1.50", "40"], ["Cup", "7.25", "0"], ["Lamp", "20.00", "3"]], lines[2:]
