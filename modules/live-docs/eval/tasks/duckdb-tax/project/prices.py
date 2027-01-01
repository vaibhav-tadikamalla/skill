import duckdb


def with_tax(con: duckdb.DuckDBPyConnection, rate: float) -> list[tuple[int, list[float]]]:
    raise NotImplementedError
