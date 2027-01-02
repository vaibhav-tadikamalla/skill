"""sqlglot (192 source files), three user reports about its query engine, no failing test."""
from common import *
REPO = "sqlglot"; TESTS = r"^tests/"; GIVEN = ["tests/test_executor.py"]
PROMPT = """This is sqlglot. It can also run queries on plain Python data: `from sqlglot.executor import execute; execute(sql, tables={"t": [{"a": 1}]})`. All tests pass, but users sent three reports about wrong results. Find each cause and fix it, and add tests so that each bug would be caught if it came back.

A. "I show all customers with their big orders: `SELECT c.id, o.total FROM c LEFT JOIN o ON c.id = o.cid AND o.total > 100`. Customers without any order are there. A customer who has only small orders is missing."
B. "Paging does not work. `SELECT a FROM t ORDER BY a LIMIT 2` is right, `... LIMIT 2 OFFSET 1` gives one row, and `... LIMIT 2 OFFSET 2` gives none, although there are ten."
C. "`SELECT a FROM x EXCEPT ALL SELECT a FROM y` with three times 1 in x and one time 1 in y gives nothing. I expect 1 twice."

Run tests with `python3 -m pytest -q tests/test_executor.py -k "not tpc"`."""
F = "sqlglot/executor/python.py"
HASH = "                row = source_row + join_row\n                if self._join_matches(row, condition, condition_context):\n                    table.append(row)\n                    matched_source.add(source_index)\n                    matched_join.add(join_index)\n"
BUGS = {"A": (F, "                source_group, join_group\n            ):\n" + HASH, "                source_group, join_group\n            ):\n                row = source_row + join_row\n                matched_source.add(source_index)\n                matched_join.add(join_index)\n                if self._join_matches(row, condition, condition_context):\n                    table.append(row)\n"),
        "B": (F, "sort_ctx.table.rows = sort_ctx.table.rows[0 : step.offset + step.limit]", "sort_ctx.table.rows = sort_ctx.table.rows[0 : step.limit]"),
        "C": (F, "                if right_counts[row] and not step.distinct:\n                    right_counts[row] -= 1\n                elif", "                if right_counts[row] and not step.distinct:\n                    continue\n                elif")}
DROP = {"tests/test_executor.py": ["test_distinct_order_by", "test_offset_order_by", "test_set_operations"]}
def setup(root):
    project(root, REPO)
    for f, good, bad in BUGS.values(): sub(root, f, good, bad)
    for f, names in DROP.items(): drop_py_tests(root, f, names)
    commit(root)
TEST = "from sqlglot.executor import execute\n\n\ndef test_page():\n    assert execute('SELECT a FROM t ORDER BY a LIMIT 1 OFFSET 1', tables={'t': [{'a': 2}, {'a': 1}]}).rows == [(2,)]\n"
def solve(root): write(root, F, read(BASE / REPO, F)); write(root, "tests/test_new.py", TEST)
def solve2(root):
    sub(root, F, "                row = source_row + join_row\n                matched_source.add(source_index)\n                matched_join.add(join_index)\n                if self._join_matches(row, condition, condition_context):\n                    table.append(row)\n",
        "                row = source_row + join_row\n                if not self._join_matches(row, condition, condition_context):\n                    continue\n                matched_source.add(source_index)\n                matched_join.add(join_index)\n                table.append(row)\n")
    sub(root, F, "rows[0 : step.limit]", "rows[: step.limit + (step.offset or 0)]")
    sub(root, F, "                if right_counts[row] and not step.distinct:\n                    continue\n                elif", "                if not step.distinct and right_counts[row]:\n                    right_counts.subtract([row])\n                elif"); write(root, "tests/test_new.py", TEST)
def wrong(root): solve(root); sub(root, *BUGS["A"])
def wrong2(root): solve(root); sub(root, *BUGS["C"])
MUTANTS = [(f"bug {k}", *v) for k, v in BUGS.items()]
CODE = r"""
from sqlglot.executor import execute
go = lambda q, **t: execute(q, tables={k: [dict(zip(v[0], r)) for r in v[1:]] for k, v in t.items()}).rows; srt = lambda r: sorted(r, key=str)
c = [('id',), (1,), (2,), (3,)]; o = [('cid', 'total'), (1, 500), (1, 5), (2, 7), (9, 900)]
r = go('SELECT c.id, o.total FROM c LEFT JOIN o ON c.id = o.cid AND o.total > 100', c=c, o=o); assert srt(r) == [(1, 500), (2, None), (3, None)], r
r = go('SELECT c.id, o.total FROM o RIGHT JOIN c ON c.id = o.cid AND o.total > 100', c=c, o=o); assert srt(r) == [(1, 500), (2, None), (3, None)], r
r = go('SELECT c.id, o.total FROM c FULL JOIN o ON c.id = o.cid AND o.total > 100', c=c, o=o); assert srt(r) == srt([(1, 500), (2, None), (3, None), (None, 5), (None, 7), (None, 900)]), r
r = go('SELECT c.id, o.total FROM c JOIN o ON c.id = o.cid AND o.total > 100', c=c, o=o); assert r == [(1, 500)], r
t = [('a',)] + [(i,) for i in (3, 1, 2, 5, 4, 9, 8, 7, 6, 10)]
for off in range(0, 11): r = go(f'SELECT a FROM t ORDER BY a LIMIT 2 OFFSET {off}', t=t); assert r == [(i,) for i in range(off + 1, min(off + 3, 11))], (off, r)
r = go('SELECT a FROM t ORDER BY a DESC LIMIT 3 OFFSET 2', t=t); assert r == [(8,), (7,), (6,)], r; assert go('SELECT a FROM t ORDER BY a LIMIT 2', t=t) == [(1,), (2,)]
x = [('a',), (1,), (1,), (1,), (2,), (3,)]; y = [('a',), (1,), (3,), (3,)]
r = go('SELECT a FROM x EXCEPT ALL SELECT a FROM y', x=x, y=y); assert srt(r) == [(1,), (1,), (2,)], r; r = go('SELECT a FROM x EXCEPT SELECT a FROM y', x=x, y=y); assert r == [(2,)], r
r = go('SELECT a FROM x INTERSECT ALL SELECT a FROM y', x=x, y=y); assert srt(r) == [(1,), (3,)], r
print('OK')"""
def up(root):
    with tempfile.TemporaryDirectory(dir=WORK) as d:
        shutil.copytree(root, d, dirs_exist_ok=True, symlinks=True, ignore=shutil.ignore_patterns(".git", "__pycache__")); shutil.copy(BASE / REPO / "tests/test_executor.py", Path(d) / "tests/test_executor.py")
        return run(d, "python", "-m", "pytest", "-q", "-x", "-p", "no:cacheprovider", "tests/test_executor.py", "-k", "not tpc")
def check(root, reply): return all_of(lambda: code(root, CODE), lambda: up(root), lambda: (bool(added(root, "tests").strip()), "no test added"))
RESULTS = lambda root, files: py_results(root, [*files, "-k", "not tpc"], {})
