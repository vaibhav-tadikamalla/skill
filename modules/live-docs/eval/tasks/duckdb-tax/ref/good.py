import duckdb


def with_tax(con: duckdb.DuckDBPyConnection, rate: float) -> list[tuple[int, list[float]]]:
    return con.execute(
        "SELECT id, list_transform(prices, lambda p: round(p * (1 + ?::DOUBLE), 2)) FROM basket ORDER BY id", [rate]
    ).fetchall()
