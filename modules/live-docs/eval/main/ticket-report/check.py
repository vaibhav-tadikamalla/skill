import os, tempfile
from report import load_tickets, ticket_report

path = os.path.join(tempfile.mkdtemp(), "t.csv")
open(path, "w").write("id,priority,hours\n1,high,3\n2,low,1\n3,low,2.5\n")
out = ticket_report(load_tickets(path))
assert list(out.columns) == ["priority", "tickets", "hours"], list(out.columns)
got = [(str(p), int(t), float(h)) for p, t, h in out.fillna({"hours": 0, "tickets": 0}).itertuples(index=False)]
assert got == [("low", 2, 3.5), ("medium", 0, 0.0), ("high", 1, 3.0), ("urgent", 0, 0.0)], f"rows: {got}"
