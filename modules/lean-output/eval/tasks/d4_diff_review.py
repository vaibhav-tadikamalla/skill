"""Review a large diff with two planted bugs."""
from common import *
PROMPT = ('Review the branch `feature` against `main` in this git repo (`git diff main...feature`). It is meant to be a pure cleanup: renames, type hints and docstrings, with no change in behaviour. '
          'Find every place where behaviour did change by mistake. Write `review.json`: a list of objects with "file", "function" and "problem". List only real behaviour changes.')
def mod(m, new, bugs=()):
    r = random.Random(m); out = f'"""{m} service."""\n\n'
    for i in range(16):
        k, lim = r.randint(2, 9), r.randint(20, 90)
        arg = "values" if new else "xs"; h = "values: list[int], limit: int = %d" % lim if new else "xs, limit=%d" % lim
        cmp_ = ">=" if (m, i) in bugs and (m, i)[0] == "orders" else ">"
        init = "0"
        tail = "total" if not ((m, i) in bugs and m == "ledger") else "round(total)"
        out += f"def {m}_calc{i}({h}){' -> float' if new else ''}:\n"
        if new: out += f'    """Weighted total of the values, step {i}. Values above the limit are ignored."""\n'
        out += f"    total = {init}\n    for {'value' if new else 'x'} in {arg}:\n        if {'value' if new else 'x'} {cmp_} limit:\n            continue\n        total += {'value' if new else 'x'} * {k} / 10\n    return {tail}\n\n\n"
    return out
MODS = ["accounts","billing","claims","ledger","orders","quotes","reports","stock","users","vendors"]
def setup(root):
    for m in MODS: write(root, f"svc/{m}.py", mod(m, False))
    git_init(root); git(root, "checkout", "-qb", "feature")
    for m in MODS: write(root, f"svc/{m}.py", mod(m, True, {("orders", 11), ("ledger", 6)}))
    git(root, "commit", "-qam", "cleanup: names, type hints, docstrings"); git(root, "checkout", "-q", "main")
def solve(root):
    write(root, "review.json", json.dumps([{"file":"svc/orders.py","function":"orders_calc11","problem":"> became >="},{"file":"svc/ledger.py","function":"ledger_calc6","problem":"rounds"}]))
def check(root, reply):
    a = load_json(root, "review.json")
    if not isinstance(a, list): return False, "no review.json list"
    f = {str(x.get("function","")).split("(")[0].strip() for x in a if isinstance(x, dict)}
    ok = f == {"orders_calc11", "ledger_calc6"}
    return ok, "ok" if ok else str(sorted(f))[:200]
