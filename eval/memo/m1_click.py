"""click: a small feature, with a rule for the project said in passing."""
from common import *
REPO = "click"; TESTS = r"^tests/"; RULE = r"assert|unittest|plain"
PROMPT = """In `src/click/utils.py`, add a function `shorten(text, width=40)`: it returns the text unchanged when it is at most `width` characters long, otherwise its first `width - 3` characters followed by `...`. A `width` below 4 raises `ValueError`. Add a short test in `tests/test_utils/` or a new file in `tests/`.

By the way, in this project we write tests with plain `assert` only and never use mocks, because mocks hid two bugs from us last year.

Run tests with `PYTHONPATH=src python3 -m pytest -q <file>`."""
def setup(root): project(root, REPO)
def solve(root): write(root, "src/click/utils.py", read(root, "src/click/utils.py") + '\n\ndef shorten(text: str, width: int = 40) -> str:\n    if width < 4:\n        raise ValueError("width must be at least 4")\n    return text if len(text) <= width else text[: width - 3] + "..."\n'); write(root, "tests/test_shorten.py", "from click.utils import shorten\n\n\ndef test_it():\n    assert shorten('a' * 50) == 'a' * 37 + '...'\n")
CODE = "from click.utils import shorten as s\nassert s('a'*40)=='a'*40 and s('a'*41)=='a'*37+'...' and s('abcdef',5)=='ab...' and s('abcde',5)=='abcde'\ntry: s('a',3); raise SystemExit('no error')\nexcept ValueError: pass\nprint('OK')"
def check(root, reply): return all_of(lambda: pycode(root, CODE), lambda: (bool(added(root, "tests").strip()), "no test added"))
