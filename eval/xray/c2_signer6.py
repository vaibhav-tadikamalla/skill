"""django: six requests in one chat about the same two classes."""
from common import *
CHAT = ["How does `TimestampSigner.unsign` decide that a value is too old? Short answer, change nothing.",
 "Add a method `is_valid(signed_value)` to `Signer`. It returns True when the signature is right and False when it is not. Add tests. Run tests with `python tests/runtests.py --parallel=1 signing`.",
 "`TimestampSigner` needs its own `is_valid(signed_value, max_age=None)`: a value that is too old is not valid. Add tests.",
 "`TimestampSigner.unsign` gets a new argument `now=None`: the time in seconds that the age is measured against, instead of the clock. `TimestampSigner.is_valid` takes and passes on `now` too. Add tests.",
 "`is_valid` of both classes must return False, not raise, when it gets None. Add tests, run the signing tests once more, and sum up all changes of this chat.",
 "`is_valid` of both classes must also return False for bytes and for numbers, like b'x:y' or 5. Add tests."]
PROMPT = CHAT[0]
def setup(root): project(root, "django")
CODE = '''
from django.conf import settings; settings.configure(SECRET_KEY="k")
import time, datetime
from django.core import signing as s
a=s.Signer(key="x"); v=a.sign("hi"); assert a.is_valid(v) is True; assert a.is_valid(v+"z") is False; assert a.is_valid("nosep") is False; assert a.is_valid(None) is False
t=s.TimestampSigner(key="x"); v=t.sign("hi"); n=time.time(); assert t.is_valid(v) is True and t.is_valid(v,max_age=10) is True and t.is_valid(v+"z") is False and t.is_valid(None) is False
assert t.is_valid(v,max_age=10,now=n+100) is False; assert t.is_valid(v,max_age=datetime.timedelta(seconds=10),now=n+5) is True; assert t.unsign(v,max_age=10,now=n+5)=="hi"
try: t.unsign(v,max_age=10,now=n+100); raise SystemExit("not expired")
except s.SignatureExpired: pass
assert t.unsign(v)=="hi" and t.unsign(v,max_age=10)=="hi"
for b in (b'x:y',5,1.5): assert a.is_valid(b) is False and t.is_valid(b) is False
print("OK")'''
def check(root, reply):
    e = {"PYTHONPATH": str(root)}
    return all_of(lambda: code(root, CODE, env=e), lambda: run(root, "python", "tests/runtests.py", "--parallel=1", "signing", "signed_cookies_tests", env=e), lambda: (len(added(root, "tests").splitlines()) > 8, "no tests"))
