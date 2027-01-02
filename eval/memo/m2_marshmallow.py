"""marshmallow: a small fix, with a correction of earlier work in the request."""
from common import *
REPO = "marshmallow"; TESTS = r"^tests/"
PROMPT = """Add a validator `NotBlank` to `src/marshmallow/validate.py`: it accepts a text that has at least one character that is not white space, and otherwise raises `ValidationError` with the message `Field may not be blank.` (or the text given as `error=`). It returns the value unchanged. Write it like the other validators there.

Last time you put the new tests into a new file. That was wrong: here the tests of a validator always go into `tests/test_validate.py`.

Run tests with `PYTHONPATH=src python3 -m pytest -q tests/test_validate.py`."""
def setup(root): project(root, REPO)
def solve(root): write(root, "src/marshmallow/validate.py", read(root, "src/marshmallow/validate.py") + '\n\nclass NotBlank(Validator):\n    """Text with at least one visible character."""\n\n    default_message = "Field may not be blank."\n\n    def __init__(self, *, error: str | None = None):\n        self.error = error or self.default_message\n\n    def __call__(self, value: str) -> str:\n        if not value.strip():\n            raise ValidationError(self.error)\n        return value\n'); write(root, "tests/test_validate.py", read(root, "tests/test_validate.py") + "\n\ndef test_not_blank():\n    assert validate.NotBlank()(' a') == ' a'\n")
CODE = "from marshmallow import validate as v, ValidationError\nassert v.NotBlank()(' a ')==' a '\nfor x,k,m in [('',{},'Field may not be blank.'),(' \\n',{},'Field may not be blank.'),(' ',{'error':'no'},'no')]:\n    try: v.NotBlank(**k)(x); raise SystemExit('no error')\n    except ValidationError as e: assert e.messages==[m], e.messages\nprint('OK')"
def check(root, reply): return all_of(lambda: pycode(root, CODE), lambda: tests(root, "tests/test_validate.py"), lambda: (bool(added(root, "tests/test_validate.py").strip()), "no test in tests/test_validate.py"))
