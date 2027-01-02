"""django, one fault in several places: validators that accept a line break at the end. The report names one of them."""
from common import *
REPO = "django"; TESTS = r"^tests/"; GIVEN = ["tests/auth_tests/test_validators.py", "tests/validators/tests.py"]; RUNNABLE = r"/test\w*\.py$"; RESULTS = django_results
PROMPT = """Somebody registered the user name `"bob\\n"`, with a line break at the end, next to the existing `bob`. In the admin both look the same. Django's user name validator must not accept that. Please fix it, and make sure that the other validators that ship with Django do not have the same hole. Add tests. Run tests with `python tests/runtests.py --parallel=1 validators auth_tests.test_validators`."""
A, C = "django/contrib/auth/validators.py", "django/core/validators.py"
PLANT = [(A, 'class ASCIIUsernameValidator(validators.RegexValidator):\n    regex = r"^[\\w.@+-]+\\Z"', 'class ASCIIUsernameValidator(validators.RegexValidator):\n    regex = r"^[\\w.@+-]+$"'),
  (A, 'class UnicodeUsernameValidator(validators.RegexValidator):\n    regex = r"^[\\w.@+-]+\\Z"', 'class UnicodeUsernameValidator(validators.RegexValidator):\n    regex = r"^[\\w.@+-]+$"'),
  (C, '_lazy_re_compile(r"^-?\\d+\\Z")', '_lazy_re_compile(r"^-?\\d+$")'), (C, 'slug_re = _lazy_re_compile(r"^[-a-zA-Z0-9_]+\\Z")', 'slug_re = _lazy_re_compile(r"^[-a-zA-Z0-9_]+$")'),
  (C, 'slug_unicode_re = _lazy_re_compile(r"^[-\\w]+\\Z")', 'slug_unicode_re = _lazy_re_compile(r"^[-\\w]+$")'), (C, '(?:%(sep)s%(neg)s\\d+)*\\Z"', '(?:%(sep)s%(neg)s\\d+)*$"'),
  (C, 'r"\\[([A-F0-9:.]+)\\]\\Z"', 'r"\\[([A-F0-9:.]+)\\]$"'), (C, 'r"^" + hostname_re + domain_re + tld_no_fqdn_re + r"\\Z"', 'r"^" + hostname_re + domain_re + tld_no_fqdn_re + r"$"')]
def setup(root):
    project(root, REPO)
    for f, good, bad in PLANT: sub(root, f, good, bad)
    f = "tests/validators/tests.py"; write(root, f, "".join(l for l in read(root, f).splitlines(True) if not ('\\n"' in l and ("(validate_" in l or "int_list_validator" in l))))
    sub(root, "tests/auth_tests/test_validators.py", '            "trailingnewline\\n",\n', ""); commit(root)
T = "tests/validators/test_newline.py"; TEST = "from django.core.validators import validate_slug\nfrom django.core.exceptions import ValidationError\nfrom django.test import SimpleTestCase\n\n\nclass T(SimpleTestCase):\n    def test_slug(self):\n        with self.assertRaises(ValidationError):\n            validate_slug('a\\n')\n"
def solve(root):
    for f, good, bad in PLANT: sub(root, f, bad, good)
    write(root, T, TEST)
def solve2(root):
    for f in (A, C):
        t = read(root, f)
        for g, good, bad in PLANT:
            if g == f: t = t.replace(bad, bad[:bad.rindex("$")] + "(?!\\n)$" + bad[bad.rindex("$") + 1:])
        write(root, f, t)
    write(root, T, TEST)
def wrong(root): sub(root, *PLANT[0][:1], PLANT[0][2], PLANT[0][1]); sub(root, A, PLANT[1][2], PLANT[1][1]); write(root, T, TEST)
def wrong_one(root): solve(root); sub(root, C, PLANT[5][1], PLANT[5][2])
CODE = r"""
from django.conf import settings; settings.configure(); import django; django.setup()
from django.core import validators as v
from django.core.exceptions import ValidationError
from django.contrib.auth.validators import ASCIIUsernameValidator, UnicodeUsernameValidator
bad = []
for name, f, x in [('ascii user', ASCIIUsernameValidator(), 'bob'), ('unicode user', UnicodeUsernameValidator(), 'bob'), ('integer', v.validate_integer, '42'), ('slug', v.validate_slug, 'a-b'), ('unicode slug', v.validate_unicode_slug, 'a-b'),
    ('int list', v.int_list_validator(sep='.'), '1.2'), ('comma list', v.validate_comma_separated_integer_list, '1,2'), ('email', v.validate_email, 'a@b.com'), ('email ip', v.validate_email, 'a@[127.0.0.1]'), ('domain', v.validate_domain_name, 'example.com'), ('domain ascii', v.DomainNameValidator(accept_idna=False), 'example.com'), ('url', v.URLValidator(), 'http://a.com/')]:
    f(x)
    for y in (x + '\n',):
        try: f(y); bad.append(name)
        except ValidationError: pass
assert not bad, bad
print('OK')"""
def check(root, reply): e = {"PYTHONPATH": str(root)}; return all_of(lambda: code(root, CODE, env=e), lambda: run(root, "python", "tests/runtests.py", "--parallel=1", "validators", "auth_tests.test_validators", "forms_tests.field_tests", env=e), lambda: (bool(added(root, "tests").strip()), "no test added"))
MUTANTS = [(n, *PLANT[i]) for i, n in ((0, "ascii user"), (1, "unicode user"), (2, "integer"), (3, "slug"), (5, "int list"), (6, "email ip"))]
