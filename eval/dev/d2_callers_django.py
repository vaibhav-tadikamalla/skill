"""django: change a function and every caller (code-map's callers-django, with its corrected check)."""
from common import *
KIND = "django"
PROMPT = """Make the argument of `django.utils.http.http_date` required and keyword-only: `http_date(*, epoch_seconds)`. Passing None explicitly must still mean "now". Fix every caller in the code and in the tests."""
def setup(root): project(root, "django")
def solve(root):
    for d in ("django", "tests"):
        for f in (Path(root) / d).rglob("*.py"):
            s = f.read_text(errors="ignore"); n = re.sub(r"(?<![\w.])http_date\((?=\s*[^)\s*])(?!epoch_seconds=)", "http_date(epoch_seconds=", re.sub(r"(?<!_)http_date\(\)", "http_date(epoch_seconds=None)", s))
            if f.name == "http.py" and "utils" in f.parts: n = n.replace("def http_date(epoch_seconds=None)", "def http_date(*, epoch_seconds)")
            if n != s: f.write_text(n)
CODE = '''
import ast, pathlib, inspect
from django.utils.http import http_date
p = inspect.signature(http_date).parameters
assert list(p) == ["epoch_seconds"] and p["epoch_seconds"].kind is inspect.Parameter.KEYWORD_ONLY and p["epoch_seconds"].default is inspect.Parameter.empty
assert http_date(epoch_seconds=0) == "Thu, 01 Jan 1970 00:00:00 GMT"; assert http_date(epoch_seconds=None).endswith("GMT")
bad = []
for root in ("django", "tests"):
    for f in pathlib.Path(root).rglob("*.py"):
        s = f.read_text(errors="ignore")
        if "http_date" not in s: continue
        tree = ast.parse(s)
        def expects(w):
            c = w.items[0].context_expr
            return isinstance(c, ast.Call) and getattr(c.func, "attr", "").startswith("assertRaises") and bool(c.args) and getattr(c.args[0], "id", "") == "TypeError"
        meant = {id(c) for w in ast.walk(tree) if root == "tests" and isinstance(w, ast.With) and expects(w) for c in ast.walk(w)}
        for n in ast.walk(tree):
            if id(n) in meant: continue
            if isinstance(n, ast.Call) and (getattr(n.func, "id", None) or getattr(n.func, "attr", None)) == "http_date" and (n.args or not n.keywords): bad.append((str(f), n.lineno))
assert not bad, bad
print("OK")'''
def check(root, reply):
    e = {"PYTHONPATH": str(root)}
    return all_of(lambda: code(root, CODE, env=e), lambda: run(root, "python", "tests/runtests.py", "--parallel=1", "utils_tests.test_http", "view_tests.tests.test_static", "responses", "sitemaps_tests", "syndication_tests", "conditional_processing", "cache", env=e))
