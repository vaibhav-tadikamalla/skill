import { py, sh } from '../../lib.mjs'

py(`
import ast, inspect, pathlib
from sphinx.util.nodes import make_id
p = inspect.signature(make_id).parameters
assert list(p) == ["env", "document", "prefix", "term"] and all(p[k].kind is inspect.Parameter.KEYWORD_ONLY for k in ("prefix", "term")) and p["prefix"].default == "" and p["term"].default is None
bad, calls = [], 0
for root in ("sphinx", "tests"):
    for f in pathlib.Path(root).rglob("*.py"):
        s = f.read_text(errors="ignore")
        if "make_id" not in s: continue
        for n in ast.walk(ast.parse(s)):
            if isinstance(n, ast.Call) and getattr(n.func, "id", None) == "make_id":
                own = any(isinstance(m, ast.ImportFrom) and m.module == "docutils.nodes" and any(a.name == "make_id" for a in m.names) for m in ast.walk(ast.parse(s)))
                if own: bad += [(str(f), n.lineno)] if n.keywords else []
                else:
                    calls += 1
                    if len(n.args) > 2: bad.append((str(f), n.lineno))
assert not bad and calls >= 12, (bad, calls)
`)
sh('python', '-m', 'pytest', '-q', '-p', 'no:cacheprovider', 'tests/test_domains', 'tests/test_util/test_util_nodes.py')
