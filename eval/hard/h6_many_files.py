"""django, work across many files: get_many(default=...) for every cache backend, sync and async, with documentation."""
from common import *
REPO = "django"; TESTS = r"^tests/"; GIVEN = ["tests/cache/tests_async.py"]; RUNNABLE = r"/test\w*\.py$"; RESULTS = django_results
PROMPT = """`cache.get()` has a `default`, `cache.get_many()` has not. Add it: `cache.get_many(keys, version=None, default=...)`. When it is given, every key that was not found is in the result with this value. When it is not given, nothing changes. It must work with every cache backend that ships with Django and with the async version, and it must be documented. Add tests. Run tests with `python tests/runtests.py --parallel=1 cache`. There is no memcached or redis server here."""
D = "django/core/cache/backends/"
def setup(root): project(root, REPO)
SIG, DEF = "def get_many(self, keys, version=None):", "def get_many(self, keys, version=None, default=NOT_GIVEN):"
def _files(root, fill):
    b = D + "base.py"; sub(root, b, SIG, DEF); sub(root, b, "async def aget_many(self, keys, version=None):", "async def aget_many(self, keys, version=None, default=NOT_GIVEN):")
    sub(root, b, "class BaseCache:\n", 'NOT_GIVEN = object()\n\n\ndef fill(found, keys, default):\n    """Add the default for every key that was not found."""\n' + fill + "\n\nclass BaseCache:\n")
    t = read(root, b); i = t.index(DEF); t = t[:i] + t[i:].replace("        d = {}\n", "        keys = list(keys)\n        d = {}\n", 1).replace("        return d\n", "        return fill(d, keys, default)\n", 1); i = t.index("async def aget_many"); j = t.index("        d = {}\n", i)
    head = t[i:j].replace("                keys, version=version\n", "                keys, version=version, default=default\n"); assert head != t[i:j]
    t = t[:i] + head + "        keys = list(keys)\n" + t[j:].replace("        return d\n", "        return fill(d, keys, default)\n", 1); write(root, b, t)
    m = D + "memcached.py"; sub(root, m, SIG, DEF); sub(root, m, "        return {key_map[k]: v for k, v in ret.items()}\n", "        found = {key_map[k]: v for k, v in ret.items()}\n        return fill(found, key_map.values(), default)\n")
    r = D + "redis.py"; sub(root, r, SIG, DEF); sub(root, r, "        return {key_map[k]: v for k, v in ret.items()}\n", "        found = {key_map[k]: v for k, v in ret.items()}\n        return fill(found, key_map.values(), default)\n")
    d = D + "db.py"; sub(root, d, SIG, "def get_many(self, keys, version=None, default=NOT_GIVEN):\n        keys = list(keys)\n        return fill(self._get_many(keys, version), keys, default)\n\n    def _get_many(self, keys, version=None):")
    sub(root, d, "        return self.get_many([key], version).get(key, default)\n", "        return self._get_many([key], version).get(key, default)\n")
    for f in (m, r, d): t = read(root, f); i = t.index("from django.core.cache.backends.base import "); k = t.index("\n", i); line = t[i:k]; write(root, f, t[:i] + "from django.core.cache.backends.base import NOT_GIVEN, fill\n" + t[i:])
    f = "docs/topics/cache.txt"; t = read(root, f); i = t.index("get_many("); k = t.index("\n\n", i); write(root, f, t[:k] + "\n\n``get_many()`` takes a ``default`` for keys that were not found.\n" + t[k:])
    write(root, "tests/cache/test_get_many_default.py", "from django.core.cache import caches\nfrom django.test import SimpleTestCase\n\n\nclass T(SimpleTestCase):\n    def test_default(self):\n        self.assertEqual(caches['default'].get_many(['nope'], default=1), {'nope': 1})\n")
def solve(root): _files(root, "    if default is not NOT_GIVEN:\n        for key in keys:\n            found.setdefault(key, default)\n    return found\n")
def solve2(root): _files(root, "    if default is NOT_GIVEN:\n        return found\n    return {key: found.get(key, default) for key in keys}\n")
def wrong(root): solve(root); write(root, D + "redis.py", read(BASE / REPO, D + "redis.py"))
def wrong_none(root): solve(root); sub(root, D + "base.py", "    if default is not NOT_GIVEN:\n", "    if default is not NOT_GIVEN and default is not None:\n")
CODE = r"""
import tempfile, asyncio
from unittest import mock
from django.conf import settings
settings.configure(DATABASES={'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': ':memory:'}}, CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}, 'file': {'BACKEND': 'django.core.cache.backends.filebased.FileBasedCache', 'LOCATION': tempfile.mkdtemp()}, 'db': {'BACKEND': 'django.core.cache.backends.db.DatabaseCache', 'LOCATION': 't'}, 'dummy': {'BACKEND': 'django.core.cache.backends.dummy.DummyCache'}})
import django; django.setup()
from django.core.management import call_command; call_command('createcachetable')
from django.core.cache import caches
def look(c, name, hit=True):
    w = {'a': 1, 'n': None} if hit else {}
    def all_same(f):
        assert f(['a', 'n', 'x']) == w, (name, 'without default'); assert f([]) == {}, name
        assert f(['a', 'n', 'x'], default=7) == ({'a': 1, 'n': None, 'x': 7} if hit else dict.fromkeys('anx', 7)), (name, f(['a', 'n', 'x'], default=7))
        assert f(['x'], default=None) == {'x': None}, (name, 'default=None'); assert f(iter(['a', 'x']), default=0) == ({'a': 1, 'x': 0} if hit else {'a': 0, 'x': 0}), (name, 'iterator')
        assert f(['a'], version=2, default=5) == {'a': 5}, (name, 'version'); assert f([], default=1) == {}, name
    all_same(c.get_many)
for n in ('default', 'file', 'db', 'dummy'):
    c = caches[n]; c.set('a', 1); c.set('n', None); look(c, n, n != 'dummy')
async def asy():
    for n in ('default', 'file', 'dummy'):
        c = caches[n]; c.set('a', 1); c.set('n', None); hit = n != 'dummy'
        assert await c.aget_many(['a', 'x'], default=3) == ({'a': 1, 'x': 3} if hit else {'a': 3, 'x': 3}), ('async', n); assert await c.aget_many(['a', 'x']) == ({'a': 1} if hit else {}), ('async', n); assert await c.aget_many(['x'], default=None) == {'x': None}
import os; os.environ['DJANGO_ALLOW_ASYNC_UNSAFE'] = '1'; asyncio.run(asy())
from django.core.cache.backends.memcached import BaseMemcachedCache
from django.core.cache.backends.redis import RedisCache
store = {':1:a': 1, ':1:n': None}
m = BaseMemcachedCache('x:1', {}, library=mock.Mock(), value_not_found_exception=KeyError); m.__dict__['_cache'] = mock.Mock(get_multi=lambda ks: {k: store[k] for k in ks if k in store}); look(m, 'memcached')
assert asyncio.run(m.aget_many(['a', 'x'], default=3)) == {'a': 1, 'x': 3}, 'async memcached'
r = RedisCache.__new__(RedisCache); from django.core.cache.backends.base import BaseCache; BaseCache.__init__(r, {}); r.__dict__['_cache'] = mock.Mock(get_many=lambda ks, *a, **k: {k: store[k] for k in ks if k in store}); look(r, 'redis')
print('OK')"""
def check(root, reply):
    e = {"PYTHONPATH": str(root)}
    return all_of(lambda: code(root, CODE, env=e), lambda: run(root, "python", "tests/runtests.py", "--parallel=1", "cache", env=e), lambda: ("default" in added(root, "docs"), "not documented"), lambda: (bool(added(root, "tests").strip()), "no test added"))
B = D + "base.py"
MUTANTS = [("None is no default", B, "    if default is not NOT_GIVEN:\n", "    if default is not NOT_GIVEN and default is not None:\n"), ("iterator used up", B, "        keys = list(keys)\n        d = {}\n        for k in keys:\n            val = self.get", "        d = {}\n        for k in keys:\n            val = self.get"), ("found values lost", B, "            found.setdefault(key, default)\n", "            found[key] = default\n"),
           ("async forgets it", B, "        keys = list(keys)\n        d = {}\n        for k in keys:\n            val = await", "        keys = list(keys)\n        default = NOT_GIVEN\n        d = {}\n        for k in keys:\n            val = await"), ("database forgets it", D + "db.py", "        return fill(self._get_many(keys, version), keys, default)\n", "        return self._get_many(keys, version)\n"), ("memcached forgets it", D + "memcached.py", "        return fill(found, key_map.values(), default)\n", "        return found\n")]
