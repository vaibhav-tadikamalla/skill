import { py, sh } from '../../lib.mjs'

process.env.PYTHONPATH = 'lib:test/lib:test'
py(`
import ast, inspect, pathlib
from ansible.utils.vars import merge_hash
p = inspect.signature(merge_hash).parameters
assert list(p) == ["x", "y", "recursive", "list_merge"] and all(p[k].kind is inspect.Parameter.KEYWORD_ONLY for k in ("recursive", "list_merge")) and p["recursive"].default is True and p["list_merge"].default == "replace"
bad, calls = [], 0
for root in ("lib", "test"):
    for f in pathlib.Path(root).rglob("*.py"):
        s = f.read_text(errors="ignore")
        if "merge_hash" not in s: continue
        for n in ast.walk(ast.parse(s)):
            if isinstance(n, ast.Call) and (getattr(n.func, "id", None) or getattr(n.func, "attr", None)) == "merge_hash":
                calls += 1
                if len(n.args) > 2: bad.append((str(f), n.lineno))
assert not bad and calls >= 20, (bad, calls)
from ansible.plugins.filter.core import combine
assert combine({"a": {"x": 1}, "l": [1]}, {"a": {"y": 2}, "l": [2]}, recursive=True, list_merge="append") == {"a": {"x": 1, "y": 2}, "l": [1, 2]}
assert merge_hash({"a": {"b": {"l": [1]}}}, {"a": {"b": {"l": [2]}}}, recursive=True, list_merge="append") == {"a": {"b": {"l": [1, 2]}}}
`)
sh('python', '-m', 'pytest', '-q', '-p', 'no:cacheprovider', 'test/units/utils/test_vars.py', 'test/units/plugins/filter')
