from order import build_order

assert list(build_order({"app": ["ui", "db"], "ui": ["core"], "db": ["core"], "core": []})) == ["core", "db", "ui", "app"]
assert list(build_order({"b": [], "a": ["z"]})) == ["b", "z", "a"]
try:
    build_order({"a": ["b"], "b": ["a"]})
except ValueError:
    pass
else:
    raise AssertionError("no ValueError for a loop")
