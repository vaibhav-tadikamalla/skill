"""werkzeug (51 source files), one vague request."""
from common import *
REPO = "werkzeug"; TESTS = r"^tests/"; GIVEN = ["tests/test_http.py", "tests/test_formparser.py", "tests/sansio/test_multipart.py"]
PROMPT = """Some of our customers upload files whose names come out wrong on our side: the name is full of percent signs. It is not all customers, and we do not know which program they use. This is the werkzeug library that we run. Please find out what is wrong and fix it, and make sure it stays fixed.

Run tests with `PYTHONPATH=src python3 -m pytest -q tests --ignore=tests/test_debug.py --ignore=tests/test_serving.py --ignore=tests/middleware` (the three left out need a terminal or a network)."""
F = "src/werkzeug/http.py"
GOOD, BAD = "                # This might be the empty string, handled next.\n                encoding = encoding.lower()\n", "                # This might be the empty string, handled next.\n"
DROP = {"tests/test_http.py": ["test_parse_options_header"]}
def setup(root): project(root, REPO); sub(root, F, GOOD, BAD); [drop_py_tests(root, f, n) for f, n in DROP.items()]; commit(root)
TEST = "from werkzeug.http import parse_options_header\n\n\ndef test_name():\n    assert parse_options_header(\"form-data; filename*=UTF-8''a%20b\")[1] == {'filename': 'a b'}\n"
def solve(root): write(root, F, read(BASE / REPO, F)); write(root, "tests/test_names.py", TEST)
def solve2(root): sub(root, F, "            # A safe list of encodings. Modern clients should only send ASCII or UTF-8.\n            # This list will not be extended further. An invalid encoding will leave the\n            # value quoted.\n            if encoding in {\"ascii\", \"us-ascii\", \"utf-8\", \"iso-8859-1\"}:\n                # invalid bytes are replaced during unquoting\n                pv =", "            if (encoding or \"\").casefold() in (\"utf-8\", \"ascii\", \"us-ascii\", \"iso-8859-1\"):\n                pv ="); write(root, "tests/test_names.py", TEST)
def wrong(root): sub(root, F, 'pv = unquote_header_value(pv).replace("%22", \'"\')', 'pv = unquote(unquote_header_value(pv))'); write(root, "tests/test_names.py", TEST)
MUTANTS = [("charset name in capitals", F, GOOD, BAD)]
CODE = r"""
from io import BytesIO
from werkzeug.http import parse_options_header as p, parse_dict_header as d
from werkzeug.test import EnvironBuilder
from werkzeug.wrappers import Request
def name(h):
    body = ('--x\r\nContent-Disposition: form-data; name="f"; ' + h + '\r\nContent-Type: text/plain\r\n\r\nhi\r\n--x--\r\n').encode()
    r = Request.from_values(input_stream=BytesIO(body), content_length=len(body), content_type='multipart/form-data; boundary=x', method='POST'); f = r.files['f']; assert f.read() == b'hi'; return f.filename
for h, want in [("filename*=UTF-8''%e2%82%ac%20rates.txt", '€ rates.txt'), ("filename*=utf-8''%C3%A9t%C3%A9.pdf", 'été.pdf'), ("filename*=Utf-8'en'a%20b.txt", 'a b.txt'), ("filename*=ISO-8859-1''%A3.txt", '£.txt'),
                ("filename*0*=UTF-8''foo-%c3%a4; filename*1*=%c3%b6.html", 'foo-äö.html'), ('filename="100%25 sure.txt"', '100%25 sure.txt'), ('filename="a%22b.txt"', 'a"b.txt'), ('filename="été.txt"', 'été.txt'), ('filename="a%20b.txt"', 'a%20b.txt')]:
    assert name(h) == want, (h, name(h))
assert p("x; a*=EVIL''%41")[1] == {'a': '%41'}, p("x; a*=EVIL''%41")
print('OK')"""
def check(root, reply): return all_of(lambda: pycode(root, CODE), lambda: upstream(root, REPO, "tests/test_http.py", "tests/test_formparser.py", "tests/sansio", "tests/test_utils.py"), lambda: (bool(added(root, "tests").strip()), "no test added"))
