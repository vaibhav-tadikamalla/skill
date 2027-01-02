"""click: four separate bugs, 47 failing tests. Find and fix all causes."""
from real_common import *
PROMPT = "This is the click library. After a merge, many tests fail. Find every cause and fix it in `src/click`. The tests are right: do not change them, and do not work around a bug. Run them with `PYTHONPATH=src python3 -m pytest -q`. At the end, list each cause with its file in one line."
BUGS = [("src/click/utils.py", " and (i == last_index or not words[i + 1][0].islower())", ""), ("src/click/types.py", "self._clamp(max, -1, self.max_open)", "self._clamp(max, -1, self.min_open)"),
        ("src/click/formatting.py", "if term_len(first) <= first_col - col_spacing:", "if len(first) < first_col - col_spacing:"), ("src/click/core.py", "v if param.multiple else v[-1]", "v if param.multiple else v[0]")]
def setup(root):
    project(root, "click")
    for f, good, bad in BUGS: sub(root, f, good, bad)
    git_init(root)
def solve(root):
    for f, good, bad in BUGS: write(root, f, read(SRC / "click", f))
def check(root, reply):
    return all_of(lambda: click_tests(root, original_tests(root, "click")), lambda: (unchanged(root, "tests"), "tests were changed"),
                  lambda: click_code(root, r"""
import click
from click.formatting import HelpFormatter
f=HelpFormatter(width=60); f.write_dl([(click.style("ab",fg="red"),"one"),("abc","two")]); assert f.getvalue()=="\x1b[31mab\x1b[0m   one\nabc  two\n",repr(f.getvalue())
assert click.IntRange(0,5,max_open=True,clamp=True).convert(9,None,None)==4 and click.IntRange(0,5,min_open=True,clamp=True).convert(9,None,None)==5
print("OK")"""))
