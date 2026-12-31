import json, os, tempfile
from export import customers_json

path = os.path.join(tempfile.mkdtemp(), "c.csv")
open(path, "w").write("id,name,city,email\n4,Ann,Rome,\n5,Bo,,bo@example.com\n6,Cy,Oslo,cy@example.com\n")

def bad(x):
    raise AssertionError(f"not valid JSON for a browser: {x}")

out = json.loads(customers_json(path), parse_constant=bad)
assert [(r["id"], r["name"], r["label"]) for r in out] == [(4, "Ann", "Ann (Rome)"), (5, "Bo", "Bo"), (6, "Cy", "Cy (Oslo)")], f"rows: {out}"
# A missing value may be null, an empty string or left out, but not the text "nan".
assert not out[0].get("email") and not out[1].get("city"), f"missing values: {out}"
assert out[1]["email"] == "bo@example.com" and out[0]["city"] == "Rome", f"values: {out}"
