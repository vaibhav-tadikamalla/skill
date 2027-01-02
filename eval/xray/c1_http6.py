"""django: six requests in one chat about the same two functions."""
from common import *
CHAT = ["In this project, what does `parse_http_date` do with two-digit years, and which functions use it? Short answer, change nothing.",
 "Give `parse_http_date_safe` a second argument `default=None` that is returned when the date is bad. Add tests. Run tests with `python tests/runtests.py --parallel=1 utils_tests.test_http`.",
 "`http_date` must also accept a `datetime.datetime`. An aware one is converted to UTC, a naive one counts as UTC. Add tests.",
 "`http_date` must raise `TypeError` when it gets a bool. Add a test.",
 "`parse_http_date_safe` must return the default for None and for an empty string, without calling `parse_http_date`. Add tests, run the whole file once more, and sum up all changes of this chat.",
 "`parse_http_date_safe` must also return the default, not raise, when it gets something that is not a string, like 5 or a list. Add a test."]
PROMPT = CHAT[0]
def setup(root): project(root, "django")
CODE = '''
import datetime as d
from unittest import mock
from django.utils import http as h
U=d.timezone.utc; x=d.datetime(2020,1,2,3,4,5); want="Thu, 02 Jan 2020 03:04:05 GMT"
assert h.http_date(x)==want; assert h.http_date(x.replace(tzinfo=U))==want; assert h.http_date(d.datetime(2020,1,2,5,4,5,tzinfo=d.timezone(d.timedelta(hours=2))))==want
assert h.http_date(0)=="Thu, 01 Jan 1970 00:00:00 GMT"; assert h.http_date().endswith("GMT")
for b in (True,False):
    try: h.http_date(b); raise SystemExit("bool taken")
    except TypeError: pass
assert h.parse_http_date_safe("nope") is None; assert h.parse_http_date_safe("nope",7)==7; assert h.parse_http_date_safe("nope",default=7)==7; assert h.parse_http_date_safe(want,7)==1577934245
with mock.patch.object(h,"parse_http_date",side_effect=AssertionError): assert h.parse_http_date_safe(None,3)==3; assert h.parse_http_date_safe("",3)==3
assert h.parse_http_date_safe(5,3)==3 and h.parse_http_date_safe([1],3)==3
print("OK")'''
def check(root, reply):
    e = {"PYTHONPATH": str(root)}
    return all_of(lambda: code(root, CODE, env=e), lambda: run(root, "python", "tests/runtests.py", "--parallel=1", "utils_tests.test_http", "view_tests.tests.test_static", "conditional_processing", env=e), lambda: (len(added(root, "tests").splitlines()) > 8, "no tests"))
