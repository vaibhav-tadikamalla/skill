"""marshmallow, hidden rules in the docs: a new validator. The project's rules stand in CONTRIBUTING.rst; the request does not mention them."""
from common import *
REPO = "marshmallow"; TESTS = r"^tests/"; GIVEN = ["tests/test_validate.py"]
PROMPT = """Add a validator `MultipleOf(number)` to `marshmallow.validate`. It accepts a value that is a multiple of `number`: with `MultipleOf(5)` the values 0, 10 and -15 are fine and 7 is not. Prices must work too, so `MultipleOf(0.1)` accepts 0.3. Add tests. Run tests with `python -m pytest -q tests/test_validate.py`."""
RULES = """Contributing to marshmallow
===========================

Setting up
----------

Install the package with its development tools, then run the tests with ``pytest``. Code is formatted with ``ruff``.

Rules for validators
--------------------

Every class in ``marshmallow.validate`` keeps these rules. A change that breaks one is sent back.

1. Arguments that can never work raise ``ValueError`` when the validator is created, not later when a value is checked.
2. The ``error`` argument is keyword-friendly and optional. The message can use ``{input}`` and the name of every other constructor argument.
3. ``repr()`` shows every constructor argument, see ``Validator._repr_args``.
4. ``True`` and ``False`` are not numbers. A validator for numbers rejects them, and everything else that is not a number, with its normal ``ValidationError``. It never lets a ``TypeError`` out.
5. A validator returns the value as it came in.

Changelog
---------

Every change that a user can see gets a line in ``CHANGELOG.rst``, in a section ``Unreleased`` at the top. Create the section when it is missing.
"""
def setup(root):
    project(root, REPO); write(root, "CONTRIBUTING.rst", RULES)
    write(root, "README.rst", read(root, "README.rst").replace("Documentation\n====", "Contributing\n============\n\nThe rules for changes are in ``CONTRIBUTING.rst``.\n\nDocumentation\n====", 1)); assert "rules for changes" in read(root, "README.rst"); commit(root)
V = "src/marshmallow/validate.py"; AT = "_SizedT = typing.TypeVar(\"_SizedT\", bound=typing.Sized)\n"
CLS = '''class MultipleOf(Validator):
    """Validator which succeeds if the value is a multiple of ``number``."""

    default_message = "Must be a multiple of {number}."

    def __init__(self, number: float, *, error: str | None = None):
        if isinstance(number, bool) or not isinstance(number, numbers.Number):
            raise ValueError("number must be a number")
        if not number or number != number or abs(number) == float("inf"):
            raise ValueError("number must be finite and not zero")
        self.number = number
        self.error = error or self.default_message

    def _repr_args(self) -> str:
        return f"number={self.number!r}"

    def _format_error(self, value) -> str:
        return self.error.format(input=value, number=self.number)

    def __call__(self, value):
        if isinstance(value, bool) or not isinstance(value, numbers.Number):
            raise ValidationError(self._format_error(value))
        try:
            ratio = Decimal(str(value)) / Decimal(str(self.number))
            ok = ratio == ratio.to_integral_value()
        except ArithmeticError:
            ok = False
        if not ok:
            raise ValidationError(self._format_error(value))
        return value


'''
T = "tests/test_multiple_of.py"; TEST = "from marshmallow import validate\n\n\ndef test_ok():\n    assert validate.MultipleOf(5)(10) == 10\n"
LOG = "Changelog\n=========\n\nUnreleased\n----------\n\n- Add `MultipleOf`.\n"
def _solve(root, cls): sub(root, V, AT, cls + AT); sub(root, V, "import re\nimport typing\n", "import math\nimport numbers\nimport re\nimport typing\n"); sub(root, V, "from operator import attrgetter\n", "from decimal import Decimal\nfrom operator import attrgetter\n"); write(root, T, TEST)
def solve(root): _solve(root, CLS); sub(root, "CHANGELOG.rst", "Changelog\n=========\n", LOG)
def solve2(root):
    a, b = CLS.index("        try:\n"), CLS.index("        if not ok:\n")
    _solve(root, CLS[:a] + "        q = float(value) / float(self.number)\n        ok = math.isfinite(q) and math.isclose(q, round(q), rel_tol=1e-9, abs_tol=1e-9)\n" + CLS[b:]); sub(root, "CHANGELOG.rst", "Changelog\n=========\n", LOG.replace("Unreleased\n----------", "4.5.0 (unreleased)\n------------------"))
def wrong(root): _solve(root, CLS)
def wrong_bool(root): solve(root); sub(root, V, "        if isinstance(value, bool) or not isinstance(value, numbers.Number):\n", "        if isinstance(value, bool):\n            return value\n        if not isinstance(value, numbers.Number):\n")
CODE = r"""
import re
from marshmallow import validate as v, ValidationError, Schema, fields
def bad(f, x, e=ValidationError):
    try: f(x)
    except e as err: return err
    raise SystemExit(f'accepted {x!r}')
m = v.MultipleOf(5)
for x in (0, 10, -15, 10.0): assert m(x) is x or m(x) == x
for x in (7, 1, -3, 5.5): bad(m, x)
c = v.MultipleOf(0.1)
for x in (0.3, 0.7, 1.1, 2, 19.9, 0): assert c(x) == x
for x in (0.35, 0.05): bad(c, x)
for n in (0, 0.0): bad(v.MultipleOf, n, ValueError)
bad(v.MultipleOf, 'x', ValueError)
for x in (True, False, 'a', '10', None, [5]): bad(m, x)
assert '5' in str(bad(m, 7))
assert str(bad(v.MultipleOf(5, error='{input} no {number}'), 7).messages[0]) == '7 no 5'
assert '5' in repr(m) and 'MultipleOf' in repr(m) and 'error=' in repr(m)
class S(Schema): a = fields.Integer(validate=v.MultipleOf(5))
assert S().load({'a': 10}) == {'a': 10} and 'a' in S().validate({'a': 11})
t = open('CHANGELOG.rst').read(); i = re.search('unreleased', t, re.I); assert i, 'changelog: no Unreleased section'
assert i.start() < t.index('4.4.0 (2026') and 'MultipleOf' in t[i.start():t.index('4.4.0 (2026')], 'changelog: no line in Unreleased'
print('OK')"""
def check(root, reply): return all_of(lambda: pycode(root, CODE), lambda: upstream(root, REPO), lambda: (bool(added(root, "tests").strip()), "no test added"))
MUTANTS = [("zero accepted", V, "        if not number or number != number", "        if number != number"), ("bool accepted", V, "        if isinstance(value, bool) or not isinstance(value, numbers.Number):", "        if isinstance(value, bool):\n            return value\n        if not isinstance(value, numbers.Number):"),
           ("float noise", V, "            ratio = Decimal(str(value)) / Decimal(str(self.number))\n            ok = ratio == ratio.to_integral_value()", "            ok = value % self.number == 0"),
           ("negative refused", V, "            ok = ratio == ratio.to_integral_value()", "            ok = ratio == ratio.to_integral_value() and ratio >= 0"), ("own message lost", V, "        self.error = error or self.default_message\n\n    def _repr_args(self) -> str:\n        return f\"number=", "        self.error = self.default_message\n\n    def _repr_args(self) -> str:\n        return f\"number=")]
