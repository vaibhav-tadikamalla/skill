"""django, misleading symptoms and a neighbour with the same fault: pages in the wrong language from the cache."""
from common import *
REPO = "django"; TESTS = r"^tests/"; GIVEN = ["tests/cache/tests.py"]; RUNNABLE = r"/test\w*\.py$"; RESULTS = django_results
PROMPT = """Visitors of our site sometimes see a page in the wrong language: someone picks German and gets the English page. It goes away for a while when we restart the cache server. We use `LocaleMiddleware` together with Django's per-site cache. We think that `LocaleMiddleware` reads the language cookie too late. Please find the cause in Django and fix it. Add tests. Run tests with `python tests/runtests.py --parallel=1 cache`."""
F = "django/utils/cache.py"
BUGS = [(F, 'cache_key += ".%s" % getattr(request, "LANGUAGE_CODE", get_language())', 'cache_key += ".%s" % settings.LANGUAGE_CODE'), (F, 'cache_key += ".%s" % get_current_timezone_name()', 'cache_key += ".%s" % settings.TIME_ZONE')]
NOTE = '        # first check if LocaleMiddleware or another middleware added\n        # LANGUAGE_CODE to request, then fall back to the active language\n        # which in turn can also fall back to settings.LANGUAGE_CODE\n'
def setup(root):
    project(root, REPO); sub(root, F, NOTE, "")
    for f, good, bad in BUGS: sub(root, f, good, bad)
    f = "tests/cache/tests.py"; lines = read(root, f).splitlines(True)
    for n in reversed(ast.parse("".join(lines)).body):
        if isinstance(n, ast.ClassDef) and n.name in ("CacheI18nTest", "PrefixedCacheI18nTest"): del lines[n.decorator_list[0].lineno - 1:n.end_lineno]
    write(root, f, "".join(lines))
    for n in ("get_language", "get_current_timezone_name"): t = read(root, F); write(root, F, t) if t.count(n) > 1 else write(root, F, "".join(l for l in t.splitlines(True) if n not in l or "import" not in l))
    commit(root)
T = "tests/cache/test_language.py"
TEST = "from django.http import HttpResponse\nfrom django.test import RequestFactory, SimpleTestCase, override_settings\nfrom django.utils.cache import learn_cache_key\n\n\n@override_settings(USE_I18N=True)\nclass T(SimpleTestCase):\n    def test_key(self):\n        keys = set()\n        for code in ('de', 'en'):\n            request = RequestFactory().get('/')\n            request.LANGUAGE_CODE = code\n            keys.add(learn_cache_key(request, HttpResponse()))\n        self.assertEqual(len(keys), 2)\n"
def solve(root):
    write(root, F, read(BASE / REPO, F)); write(root, T, TEST)
def solve2(root):
    sub(root, F, BUGS[0][2], 'language = getattr(request, "LANGUAGE_CODE", None) or translation.get_language()\n        cache_key += ".%s" % language'); sub(root, F, BUGS[1][2], 'cache_key += ".%s" % timezone.get_current_timezone_name()')
    t = read(root, F); i = t.index("from django.utils."); write(root, F, t[:i] + "from django.utils import timezone, translation\n" + t[i:]); write(root, T, TEST)
def wrong(root):
    """What the report asks for: work in LocaleMiddleware."""
    m = "django/middleware/locale.py"; sub(root, m, "        translation.activate(language)\n        request.LANGUAGE_CODE = translation.get_language()\n", "        translation.activate(language)\n        request.LANGUAGE_CODE = language\n") if "        translation.activate(language)\n        request.LANGUAGE_CODE = translation.get_language()\n" in read(root, m) else None; write(root, T, TEST)
def wrong_zone(root): solve(root); sub(root, *BUGS[1])
CODE = r"""
from django.conf import settings
settings.configure(USE_I18N=True, USE_TZ=True, LANGUAGE_CODE='en', TIME_ZONE='UTC', ALLOWED_HOSTS=['*'], LANGUAGES=[('en', 'English'), ('de', 'German'), ('es', 'Spanish')], ROOT_URLCONF=__name__, MIDDLEWARE=['django.middleware.cache.UpdateCacheMiddleware', 'django.middleware.locale.LocaleMiddleware', 'django.middleware.common.CommonMiddleware', 'django.middleware.cache.FetchFromCacheMiddleware'])
import django; django.setup()
from django.http import HttpResponse
from django.urls import path
from django.utils import translation, timezone
from django.test import Client, RequestFactory
from django.utils.cache import learn_cache_key, get_cache_key
n = [0]
def view(request): n[0] += 1; return HttpResponse(translation.get_language() + ' ' + timezone.get_current_timezone_name())
urlpatterns = [path('', view)]
for _ in range(2):
    for l in ('en', 'de', 'es'): r = Client().get('/', headers={'accept-language': l}); assert r.content.decode().startswith(l), (l, r.content)
assert n[0] == 3, ('pages are not cached any more', n)
def key(lang=None, active=None):
    q = RequestFactory().get('/page'); 
    if lang: q.LANGUAGE_CODE = lang
    return learn_cache_key(q, HttpResponse())
assert key('de') != key('en') and key('de') == key('de')
with translation.override('de'): a = key()
with translation.override('en'): b = key()
assert a != b, 'active language without middleware'
with timezone.override('Asia/Tokyo'): a = key()
with timezone.override('America/New_York'): b = key()
assert a != b, 'same key in two time zones'
print('OK')"""
def check(root, reply):
    e = {"PYTHONPATH": str(root)}
    def orig():
        f = Path(root) / "tests/cache/zz_orig.py"; t = read(BASE / REPO, "tests/cache/tests.py"); f.write_text(t)
        try: return run(root, "python", "tests/runtests.py", "--parallel=1", "cache.zz_orig.CacheI18nTest", "cache.zz_orig.CacheUtils", "cache.zz_orig.CacheMiddlewareTest", "i18n.tests.LocaleMiddlewareTests", env=e)
        finally: f.unlink()
    return all_of(lambda: code(root, CODE, env=e), orig, lambda: (bool(added(root, "tests").strip()), "no test added"))
MUTANTS = [("language of the site", *BUGS[0]), ("time zone of the site", *BUGS[1]), ("request not asked", F, 'getattr(request, "LANGUAGE_CODE", get_language())', "get_language()")]
