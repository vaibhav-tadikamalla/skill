import { py, sh } from '../../lib.mjs'

// Added after round 1, not a replacement: check.mjs is locked and unchanged. That one wrongly fails a correct
// solution that also tests that a positional call raises TypeError. The report shows both results.

py(`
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
        # In the tests only: a call inside assertRaises(TypeError) checks that the old style now fails.
        def expects(w):
            c = w.items[0].context_expr
            return isinstance(c, ast.Call) and getattr(c.func, "attr", "").startswith("assertRaises") and bool(c.args) and getattr(c.args[0], "id", "") == "TypeError"
        meant = {id(c) for w in ast.walk(tree) if root == "tests" and isinstance(w, ast.With) and expects(w) for c in ast.walk(w)}
        for n in ast.walk(tree):
            if id(n) in meant: continue
            if isinstance(n, ast.Call) and (getattr(n.func, "id", None) or getattr(n.func, "attr", None)) == "http_date" and (n.args or not n.keywords): bad.append((str(f), n.lineno))
assert not bad, bad
`)
sh('python', 'tests/runtests.py', '--parallel=1', 'utils_tests.test_http', 'view_tests.tests.test_static', 'responses', 'sitemaps_tests', 'syndication_tests', 'conditional_processing', 'cache')
