"""werkzeug, misleading symptoms: the report blames the wrong part, and the one symptom has two causes."""
from common import *
REPO = "werkzeug"; TESTS = r"^tests/"; GIVEN = ["tests/test_wsgi.py", "tests/test_wrappers.py"]
PROMPT = """Customers who resume a broken download sometimes get a damaged file. Our app streams the files: `Response(chunks(), direct_passthrough=True)` with a generator, then `response.make_conditional(environ, accept_ranges=True, complete_length=size)`. In our logs the `Content-Range` and `Content-Length` headers of the damaged answers are right. Files that we serve straight from disk are never damaged. We think that `make_conditional` mixes up the ETag, because it happened less often after we switched ETags off. Please find out what is wrong and fix it in werkzeug. Add tests. Run tests with `python -m pytest -q tests/test_wsgi.py tests/test_wrappers.py`."""
F = "src/werkzeug/wsgi.py"
BUGS = [(F, "            while self.read_length <= self.start_byte:\n", "            while self.read_length < self.start_byte:\n"), (F, "            contextual_read_length = self.start_byte\n", "            contextual_read_length = 0\n")]
def setup(root):
    project(root, REPO)
    for f, good, bad in BUGS: sub(root, f, good, bad)
    drop_py_tests(root, "tests/test_wsgi.py", ["test_range_wrapper"]); commit(root)
T = "tests/test_ranges.py"; TEST = "from werkzeug.wsgi import _RangeWrapper\n\n\ndef test_edge():\n    assert b''.join(_RangeWrapper(iter([b'ab', b'cd', b'ef']), 2, 2)) == b'cd'\n"
def solve(root):
    for f, good, bad in BUGS: sub(root, f, bad, good)
    write(root, T, TEST)
def solve2(root):
    t = read(root, F); a = t.index("    def _next(self) -> bytes:"); b = t.index("    def close(self) -> None:\n        if hasattr(self.iterable, \"close\"):\n            self.iterable.close()\n\n\nclass LimitedStream")
    write(root, F, t[:a] + '''    def _pieces(self):
        if self.seekable:
            self.iterable.seek(self.start_byte)
            pos = self.iterable.tell()
        else:
            pos = 0
        for chunk in self.iterable:
            first, pos = pos, pos + len(chunk)
            end = len(chunk) if self.end_byte is None else min(len(chunk), self.end_byte - first)
            piece = chunk[max(self.start_byte - first, 0) : max(end, 0)]
            if piece:
                yield piece
            if self.end_byte is not None and pos >= self.end_byte:
                return

    def __next__(self) -> bytes:
        if not hasattr(self, "_gen"):
            self._gen = self._pieces()
        return next(self._gen)

''' + t[b:]); write(root, T, TEST)
def wrong(root): solve(root); sub(root, *BUGS[0])
def wrong_end(root): solve(root); sub(root, *BUGS[1])
CODE = r"""
from werkzeug.wrappers import Response
from werkzeug.test import create_environ, run_wsgi_app
data = bytes(range(65, 91))
def cut(n): return [data[i:i + n] for i in range(0, len(data), n)]
for n in (1, 2, 3, 4, 5, 13, 26):
    for a in range(0, 26):
        for b in [*range(a, 26), None]:
            r = Response((c for c in cut(n)), direct_passthrough=True)
            e = create_environ(headers={'Range': f'bytes={a}-{"" if b is None else b}'}); r.make_conditional(e, accept_ranges=True, complete_length=26)
            got = b''.join(r.get_app_iter(e)); want = data[a:None if b is None else b + 1]
            assert r.status_code == 206 and got == want, (n, a, b, got, want)
print('OK')"""
def check(root, reply): return all_of(lambda: pycode(root, CODE), lambda: upstream(root, REPO, "tests/test_wsgi.py", "tests/test_wrappers.py", "tests/test_send_file.py", "tests/middleware/test_shared_data.py"), lambda: (bool(added(root, "tests").strip()), "no test added"))
MUTANTS = [("start on a chunk edge", *BUGS[0]), ("end counted from the wrong place", *BUGS[1])]
