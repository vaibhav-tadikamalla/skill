from dataclasses import dataclass

import polars as pl


@dataclass
class Price:
    sku: str
    name: str
    supplier: str


def read_catalogue(source) -> list[Price]:
    """The supplier sends many more columns than we need."""
    table = pl.read_csv(source, columns=["sku", "supplier", "name"], infer_schema=False)
    return [Price(sku, name, supplier) for sku, name, supplier in table.iter_rows()]


def find(prices: list[Price], sku: str) -> Price | None:
    return next((p for p in prices if p.sku == sku), None)
