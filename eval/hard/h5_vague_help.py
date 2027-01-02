"""click, a vague request: coloured help pages look messy. Four small causes in two files."""
from common import *
REPO = "click"; TESTS = r"^tests/"; GIVEN = ["tests/test_formatting.py"]
PROMPT = """The help pages of our command line tools look messy since we started to use colours in them (`click.style` in option names, usage and help texts). Without colours everything is fine. Can you sort that out? Our users should not see a difference in the layout. Add tests. Run tests with `python -m pytest -q tests/test_formatting.py`."""
F, W = "src/click/formatting.py", "src/click/_textwrap.py"
PLANT = [(F, "widths[idx] = max(widths.get(idx, 0), term_len(col))", "widths[idx] = max(widths.get(idx, 0), len(col))"), (F, "            if term_len(first) <= first_col - col_spacing:\n                self.write(\" \" * (first_col - term_len(first)))", "            if len(first) <= first_col - col_spacing:\n                self.write(\" \" * (first_col - len(first)))"),
  (F, "        if text_width >= (term_len(usage_prefix) + 20):", "        if text_width >= (len(usage_prefix) + 20):"), (F, "            indent = \" \" * term_len(usage_prefix)", "            indent = \" \" * len(usage_prefix)"), (W, "                n = term_len(chunks[-1])\n", "                n = len(chunks[-1])\n")]
def setup(root):
    project(root, REPO)
    for f, good, bad in PLANT: sub(root, f, good, bad)
    t = read(root, "tests/test_formatting.py"); names = [n.name for n in ast.parse(t).body if isinstance(n, ast.FunctionDef) and ("style" in ast.get_source_segment(t, n) or "ansi" in ast.get_source_segment(t, n).lower())]
    drop_py_tests(root, "tests/test_formatting.py", names); write(root, "CHANGES.md", "\n".join(l for l in read(root, "CHANGES.md").splitlines() if "ANSI" not in l) + "\n"); commit(root)
T = "tests/test_colour_help.py"; TEST = "import click\n\n\ndef test_dl():\n    f = click.HelpFormatter()\n    f.write_dl([(click.style('-a', fg='red'), 'x'), ('-bcd', 'y')])\n    assert click.unstyle(f.getvalue()) == '-a    x\\n-bcd  y\\n'\n"
def solve(root):
    for f, good, bad in PLANT: sub(root, f, bad, good)
    write(root, T, TEST)
def solve2(root):
    for f, good, bad in PLANT: sub(root, f, bad, good.replace("term_len(", "_visible("))
    for f in (F, W): sub(root, f, "from ._compat import term_len\n", "from ._compat import strip_ansi\nfrom ._compat import term_len\n"); write(root, f, read(root, f).replace("\n\ndef ", "\n\ndef _visible(text: str) -> int:\n    return len(strip_ansi(text))\n\n\ndef ", 1))
    write(root, T, TEST)
def wrong(root): solve(root); sub(root, *PLANT[4])
def wrong_usage(root): solve(root); sub(root, *PLANT[3])
CODE = r"""
import click
from click.formatting import wrap_text
def both(build, width=60):
    out = []
    for s in (lambda x, **k: x, click.style):
        f = click.HelpFormatter(width=width); build(f, s); out.append(click.unstyle(f.getvalue()))
    assert out[0] == out[1], '\n--- plain\n' + out[0] + '\n--- coloured\n' + out[1]
words = 'the quick brown fox jumps over the lazy dog and runs away from all the others in the big dark forest'.split()
both(lambda f, s: f.write_dl([(s('--name', fg='red'), 'x'), ('--much-longer TEXT', 'y'), (s('-a', fg='blue', bold=True), ' '.join(s(w, fg='green') for w in words))]))
both(lambda f, s: f.write_dl([(s('--a-very-long-option-name-here', fg='red'), 'text'), ('-b', 'y')]))
both(lambda f, s: f.write_text(' '.join(s(w, fg='green', bold=True) for w in words)))
for w in (40, 60, 80): both(lambda f, s: f.write_usage('prog', ' '.join(f'[{x}]' for x in words), prefix=s('Usage: ', fg='yellow', bold=True)), w)
both(lambda f, s: f.write_usage(s('prog', fg='red', bold=True), ' '.join(f'[{x}]' for x in words)), 50)
both(lambda f, s: f.write_usage('prog ' + s('x' * 20, fg='red'), 'a b c d e f g h i j k l m n'), 48)
from click.testing import CliRunner
def page(s):
    @click.command(help=' '.join(s(w, fg='cyan') for w in words))
    @click.option('--one', help=' '.join(s(w, bold=True) for w in words))
    @click.option('--twotwo', metavar=s('FILE', fg='red'), help='short')
    def c(one, twotwo): pass
    return click.unstyle(CliRunner().invoke(c, ['--help'], color=True, prog_name='c').output)
assert page(lambda x, **k: x) == page(click.style), page(click.style)
print('OK')"""
def check(root, reply): return all_of(lambda: pycode(root, CODE), lambda: upstream(root, REPO, "tests/test_formatting.py", "tests/test_commands.py", "tests/test_custom_classes.py", "tests/test_options.py"), lambda: (bool(added(root, "tests").strip()), "no test added"))
MUTANTS = [(n, *PLANT[i]) for i, n in ((0, "column width"), (1, "padding"), (3, "usage indent"), (4, "line length"))]
