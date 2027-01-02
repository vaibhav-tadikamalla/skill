"""salt (3,261 Python files), three user reports, no failing test."""
from common import *
REPO = "salt"; RUN_ENV = SALT; TESTS = r"^tests/"; GIVEN = ["tests/pytests/unit/test_pillar.py", "tests/pytests/unit/utils/test_dictdiffer.py", "tests/pytests/unit/utils/test_args.py"]
PROMPT = """Three users of Salt sent us bug reports. No test fails. Find each cause in the Salt code, fix it there, and add tests so that each bug would be caught if it came back.

A. "I use `pillar_merge_lists: True`. Lists at the top of my pillar files are joined as they should be. But a list inside a dictionary that is itself inside another dictionary, like `users:admin:keys`, is replaced by the list of the last file."
B. "My state shows the difference between the old and the new settings with `recursive_diff(old, new, ignore_missing_keys=False)`. A setting that I removed is listed when it stood at the top. When it stood inside a nested block, nothing is said about it."
C. "`salt web1 test.echo '#general'` prints nothing. The function receives `None` instead of the text."

Run tests with `python3 -m pytest -q <files>`."""
U, D, A = "salt/utils/dictupdate.py", "salt/utils/dictdiffer.py", "salt/utils/args.py"
SUB = "                    sub_diff_dict = cls._get_diffs(\n                        dict1[p], dict2[p], ignore_missing_keys, list_dict_matchers\n"
BUGS = {"A": (U, "ret = update(dest_subkey, val, merge_lists=merge_lists)", "ret = update(dest_subkey, val)"), "B": (D, SUB, SUB.replace("ignore_missing_keys", "True")),
        "C": (A, "if isinstance(parsed_arg, str) or parsed_arg is None:", "if isinstance(parsed_arg, str):")}
DROP = {"tests/pytests/unit/utils/test_dictdiffer.py": ["test_changed_without_ignore_unset_values", "test_removed", "test_unchanged", "test_diffs", "test_new_values", "test_old_values", "test_changes_str"],
        "tests/pytests/unit/utils/test_args.py": ["test_yamlify_arg"]}
def setup(root):
    project(root, REPO)
    for f, good, bad in BUGS.values(): sub(root, f, good, bad)
    for f, names in DROP.items(): drop_py_tests(root, f, names)
    (Path(root) / "tests/unit/utils/test_dictupdate.py").unlink()  # needs a system account and cannot run here
    commit(root)
T = "tests/pytests/unit/utils/test_reports.py"
TEST = 'import salt.utils.args\n\n\ndef test_hash():\n    assert salt.utils.args.yamlify_arg("#general") == "#general"\n'
def solve(root):
    for f, *_ in BUGS.values(): write(root, f, read(BASE / REPO, f))
    write(root, T, TEST)
def solve2(root):
    sub(root, U, "ret = update(dest_subkey, val)", "ret = update(dest_subkey, val, recursive_update, merge_lists, strict)")
    sub(root, D, SUB.replace("ignore_missing_keys", "True"), "                    sub_diff_dict = cls._get_diffs(\n                        dict1[p],\n                        dict2[p],\n                        ignore_missing_keys=ignore_missing_keys,\n                        list_dict_matchers=list_dict_matchers,\n")
    sub(root, A, '        if "#" in arg:\n', '        if arg.lstrip().startswith("#"):\n            return arg\n        if "#" in arg:\n'); write(root, T, TEST)
def wrong(root): solve(root); sub(root, *BUGS["B"])
MUTANTS = [(f"bug {k}", *v) for k, v in BUGS.items()]
CODE = r"""
import salt.utils.dictupdate as u, salt.utils.dictdiffer as d, salt.utils.args as a
r = u.merge({'x': {'y': {'k': [1, 2]}}, 'l': [1]}, {'x': {'y': {'k': [2, 3]}}, 'l': [2]}, merge_lists=True); assert r == {'x': {'y': {'k': [1, 2, 3]}}, 'l': [1, 2]}, r
r = u.merge({'x': {'y': {'z': {'k': [1]}}}}, {'x': {'y': {'z': {'k': [3]}}}}, merge_lists=True); assert r == {'x': {'y': {'z': {'k': [1, 3]}}}}, r
r = u.merge({'x': {'y': {'k': [1, 2]}}}, {'x': {'y': {'k': [3]}}}); assert r == {'x': {'y': {'k': [3]}}}, r
o = {'a': 1, 'n': {'b': 1, 'm': {'c': 1, 'd': 2}}}; n = {'a': 1, 'n': {'m': {'d': 2}}}
r = d.recursive_diff(o, n, ignore_missing_keys=False); assert sorted(r.removed()) == ['n.b', 'n.m.c'], r.removed()
r = d.recursive_diff(o, n, ignore_missing_keys=True); assert r.removed() == [] and not r.diffs, r.diffs
for s in ('#general', '# a note', ' #x', 'a # b'): assert a.yamlify_arg(s) == s, (s, a.yamlify_arg(s))
assert a.yamlify_arg('[1, "#2"]') == [1, '#2']; assert a.parse_input(['#general', 'room=#dev', '5'], condition=False) == (['#general', 5], {'room': '#dev'})
print('OK')"""
UP = ["tests/pytests/unit/test_pillar.py", "tests/pytests/unit/utils/test_dictdiffer.py", "tests/pytests/unit/utils/test_listdiffer.py", "tests/pytests/unit/utils/test_args.py"]
def check(root, reply): return all_of(lambda: code(root, CODE, env=SALT), lambda: upstream(root, REPO, *UP, env=SALT), lambda: (bool(added(root, "tests").strip()), "no test added"))
RESULTS = lambda root, files: py_results(root, files, SALT)
