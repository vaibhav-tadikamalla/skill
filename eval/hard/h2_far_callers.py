"""sqlglot, distant callers: a helper changes, and callers in other folders count on the old behaviour."""
from common import *
REPO = "sqlglot"; TESTS = r"^tests/"; GIVEN = ["tests/test_helper.py"]; RUN_ENV = {}
PROMPT = """`seq_get(seq, index)` in `sqlglot/helper.py` has bitten us again: a parser function called `seq_get(args, i - 1)` with `i = 0` and silently got the last argument instead of nothing. Change `seq_get` so that a negative index always gives `None`. What sqlglot does for its users must stay the same. Add tests. Run tests with `python -m pytest -q <files>`."""
H = "sqlglot/helper.py"
def setup(root): project(root, REPO)
OLD = "    try:\n        return seq[index]\n    except IndexError:\n        return None\n"
NEW = "    if index < 0:\n        return None\n" + OLD
Q, S, B = "sqlglot/optimizer/qualify_tables.py", "sqlglot/optimizer/scope.py", "sqlglot/parsers/bigquery.py"
T = "tests/test_seq_get.py"; TEST = "from sqlglot.helper import seq_get\n\n\ndef test_neg():\n    assert seq_get([1], -1) is None\n"
def _solve(root, last, third):
    sub(root, H, OLD, NEW); write(root, T, TEST)
    sub(root, Q, 'if pivot := seq_get(derived_table.args.get("pivots") or [], -1):', f'if pivot := {last("derived_table.args.get(" + chr(34) + "pivots" + chr(34) + ")")}:')
    sub(root, Q, 'if pivot := seq_get(source.args.get("pivots") or [], -1):', f'if pivot := {last("source.args.get(" + chr(34) + "pivots" + chr(34) + ")")}:')
    sub(root, S, "    return seq_get(traverse_scope(expression), -1)", "    scopes = traverse_scope(expression)\n    return scopes[-1] if scopes else None")
    for n in (3, 4): sub(root, B, f"seq_get(table_parts, -{n})", third(n))
def solve(root): _solve(root, lambda x: f"({x} or [None])[-1]", lambda n: f"(table_parts[-{n}] if len(table_parts) >= {n} else None)")
def solve2(root): _solve(root, lambda x: f"seq_get(({x} or [])[::-1], 0)", lambda n: f"seq_get(table_parts, len(table_parts) - {n})")
def wrong(root): sub(root, H, OLD, NEW); write(root, T, TEST)
def wrong_bigquery(root): solve(root); t = read(root, B).replace("(table_parts[-3] if len(table_parts) >= 3 else None)", "seq_get(table_parts, -3)"); write(root, B, t)
CODE = r"""
import sqlglot
from sqlglot.helper import seq_get
from sqlglot import exp, parse_one
from sqlglot.optimizer.scope import build_scope
from sqlglot.optimizer.qualify import qualify
for s in ([1, 2], (1, 2), 'ab', []):
    assert seq_get(s, -1) is None and seq_get(s, -2) is None and seq_get(s, 9) is None
assert seq_get([1, 2], 0) == 1 and seq_get([1, 2], 1) == 2 and seq_get([], 0) is None
assert build_scope(parse_one('SELECT a FROM (SELECT a FROM t) AS q')).expression.sql() == 'SELECT a FROM (SELECT a FROM t) AS q'
t = parse_one('SELECT * FROM `p.d.t`', read='bigquery').find(exp.Table); assert (t.catalog, t.db, t.name) == ('p', 'd', 't'), t
t = parse_one('SELECT * FROM `d.t`', read='bigquery').find(exp.Table); assert (t.catalog, t.db, t.name) == ('', 'd', 't'), t
t = parse_one('SELECT * FROM `p.d.INFORMATION_SCHEMA.TABLES`', read='bigquery').find(exp.Table); assert t.db and t.catalog, repr(t)
q = qualify(parse_one("SELECT * FROM (SELECT a, b, c FROM t) PIVOT(SUM(a) FOR b IN ('x', 'y'))", read='snowflake'), dialect='snowflake', schema={'T': {'A': 'int', 'B': 'text', 'C': 'int'}}).sql('snowflake'); assert 'AS "_' in q.split('PIVOT')[1], q
print('OK')"""
UP = ["tests/test_helper.py", "tests/test_optimizer.py", "tests/test_lineage.py", "tests/test_parser.py", "tests/test_build.py", "tests/test_executor.py", "tests/dialects/test_bigquery.py", "tests/dialects/test_snowflake.py", "tests/dialects/test_duckdb.py"]
def check(root, reply): return all_of(lambda: pycode(root, CODE), lambda: upstream(root, REPO, *UP, env={}), lambda: (bool(added(root, "tests").strip()), "no test added"))
RESULTS = lambda root, files: py_results(root, files, {})
MUTANTS = [("only -1 refused", H, "    if index < 0:\n", "    if index == -1:\n"), ("first lost", H, "    if index < 0:\n", "    if index <= 0:\n"), ("negative raises", H, "    if index < 0:\n        return None\n", "    if index < 0:\n        raise IndexError(index)\n")]
