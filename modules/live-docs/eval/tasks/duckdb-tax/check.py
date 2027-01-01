import duckdb
from prices import with_tax

con = duckdb.connect()
con.execute("CREATE TABLE basket(id INTEGER, prices DOUBLE[])")
con.execute("INSERT INTO basket VALUES (2, [3.0, 1.0]), (1, [10.0]), (3, [])")
out = [(i, [float(p) for p in ps]) for i, ps in with_tax(con, 0.2)]
assert out == [(1, [12.0]), (2, [3.6, 1.2]), (3, [])], out
