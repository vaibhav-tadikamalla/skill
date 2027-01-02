"""salt (3,261 Python files), feature: three new filters for file.find."""
from common import *
REPO = "salt"; RUN_ENV = SALT; TESTS = r"^tests/"; GIVEN = ["tests/pytests/unit/utils/test_find.py"]
PROMPT = """In Salt, `file.find` should learn three new options. They work like the other ones, alone or combined with them.

- `newer`: the path of a file. Matches entries that were modified later than that file (an entry with exactly the same time does not match). When that path does not exist, the option is invalid.
- `perm`: a permission mode in octal, given as a string. `644` matches when the mode is exactly that (set-uid, set-gid and sticky bits count too, so `644` does not match a file with mode `4644`). `-022` matches when all of these bits are set. `/022` matches when at least one of these bits is set. The command line turns `644` into a number, so the integer `644` must mean the same as the string. Anything that is not an octal mode is invalid.
- `empty`: with the value `True`, matches regular files of size zero and directories without any entry. Nothing else matches.

An invalid value raises `ValueError` like for the other options, so `file.find` returns its usual `error: ...` text. Describe the three options in the documentation text of `file.find` too, and add tests.

Run tests with `python3 -m pytest -q <files>`."""
F = "salt/utils/find.py"
def setup(root): project(root, REPO); (Path(root) / "tests/unit/utils/test_find.py").unlink(); commit(root)  # that file needs a system account and cannot run here
DOC = ('salt/modules/file.py', '    ``path-glob``:\n', '    New options: ``newer = path`` (modified later than that file), ``perm = mode`` (``644`` exact, ``-022`` all bits,\n    ``/022`` any bit) and ``empty = True`` (empty files and directories).\n\n    ``path-glob``:\n')
TEST = '''import os

import salt.utils.find


def test_empty(tmp_path):
    (tmp_path / "a").write_text("")
    (tmp_path / "b").write_text("x")
    assert list(salt.utils.find.find(str(tmp_path), {"empty": True})) == [str(tmp_path / "a")]
'''
NEW = '''class NewerOption(Option):
    """Match files modified later than the given file."""

    def __init__(self, key, value):
        try:
            self.mtime = os.stat(value).st_mtime_ns
        except OSError as exc:
            raise ValueError(f'cannot read "{value}": {exc}')

    def requires(self):
        return _REQUIRES_STAT

    def match(self, dirname, filename, fstat):
        return fstat.st_mtime_ns > self.mtime


class PermOption(Option):
    """Match files by mode: 644 exact, -022 all bits, /022 any bit."""

    def __init__(self, key, value):
        text = str(value).strip()
        self.style = text[0] if text[:1] in ("-", "/") else "="
        digits = text if self.style == "=" else text[1:]
        if not re.fullmatch("[0-7]{1,5}", digits) or int(digits, 8) > 0o7777:
            raise ValueError(f'invalid mode: "{value}"')
        self.mode = int(digits, 8)

    def requires(self):
        return _REQUIRES_STAT

    def match(self, dirname, filename, fstat):
        mode = stat.S_IMODE(fstat.st_mode)
        if self.style == "-":
            return mode & self.mode == self.mode
        if self.style == "/":
            return bool(mode & self.mode)
        return mode == self.mode


class EmptyOption(Option):
    """Match empty regular files and empty directories."""

    def __init__(self, key, value):
        pass

    def requires(self):
        return _REQUIRES_STAT

    def match(self, dirname, filename, fstat):
        if stat.S_ISREG(fstat.st_mode):
            return fstat.st_size == 0
        if stat.S_ISDIR(fstat.st_mode):
            return not os.listdir(os.path.join(dirname, filename))
        return False


'''
AT = "class PrintOption(Option):\n"
def solve(root): sub(root, F, AT, NEW + AT); sub(root, *DOC); write(root, "tests/pytests/unit/utils/test_find_new.py", TEST)
NEW2 = '''def _octal(value):
    try:
        mode = int(value, 8) if value.isdigit() else -1
    except ValueError:
        mode = -1
    if not 0 <= mode <= 0o7777:
        raise ValueError(f"not an octal mode: {value}")
    return mode


class _StatOption(Option):
    def requires(self):
        return _REQUIRES_STAT


class NewerOption(_StatOption):
    def __init__(self, key, value):
        if not os.path.exists(value):
            raise ValueError(f"no such file: {value}")
        self.reference = os.path.getmtime(value)

    def match(self, dirname, filename, fstat):
        return self.reference < fstat.st_mtime


class PermOption(_StatOption):
    def __init__(self, key, value):
        value = str(value)
        if value.startswith("-"):
            want = _octal(value[1:])
            self.test = lambda mode: not want & ~mode
        elif value.startswith("/"):
            want = _octal(value[1:])
            self.test = lambda mode: mode & want != 0
        else:
            want = _octal(value)
            self.test = lambda mode: mode == want

    def match(self, dirname, filename, fstat):
        return self.test(fstat[stat.ST_MODE] & 0o7777)


class EmptyOption(_StatOption):
    def __init__(self, key, value):
        self.wanted = value

    def match(self, dirname, filename, fstat):
        path = os.path.join(dirname, filename)
        kind = stat.S_IFMT(fstat[stat.ST_MODE])
        if kind == stat.S_IFDIR:
            with os.scandir(path) as entries:
                return next(entries, None) is None
        return kind == stat.S_IFREG and not fstat[stat.ST_SIZE]


'''
def solve2(root): sub(root, F, "class Finder:\n", NEW2 + "class Finder:\n"); sub(root, DOC[0], "    interval:\n\n    .. code-block:: text\n\n        [<num>w]", "    ``newer``, ``perm`` and ``empty``: reference file, octal mode and ``True``\n\n    interval:\n\n    .. code-block:: text\n\n        [<num>w]"); write(root, "tests/pytests/unit/utils/test_find_new.py", TEST)
def wrong(root): solve(root); sub(root, F, "return mode & self.mode == self.mode", "return bool(mode & self.mode)")
MUTANTS = [("same time counts as newer", F, "fstat.st_mtime_ns > self.mtime", "fstat.st_mtime_ns >= self.mtime"),
           ("all bits means any bit", F, "return mode & self.mode == self.mode", "return bool(mode & self.mode)"),
           ("any bit means all bits", F, "return bool(mode & self.mode)", "return mode & self.mode == self.mode"),
           ("set-uid bit ignored", F, "mode = stat.S_IMODE(fstat.st_mode)", "mode = fstat.st_mode & 0o777"),
           ("empty directories missed", F, "return not os.listdir(os.path.join(dirname, filename))", "return False"),
           ("missing reference file accepted", F, "            raise ValueError(f'cannot read \"{value}\": {exc}')", "            self.mtime = 0")]
CODE = r"""
import os, tempfile, salt.utils.find as f, salt.modules.file as m
d = tempfile.mkdtemp(); p = lambda n: os.path.join(d, n)
for n, mode, text, t in [('a', 0o644, '', 100), ('b', 0o4644, 'x', 200), ('c', 0o622, 'x', 300), ('e', 0o620, '', 300)]:
    open(p(n), 'w').write(text); os.chmod(p(n), mode); os.utime(p(n), (t, t))
os.mkdir(p('full')); os.mkdir(p('full/none')); os.symlink(p('nowhere'), p('link'))
for n in ('full/none', 'full', '.'): os.chmod(p(n), 0o755); os.utime(p(n), (50, 50))
def go(**o): return sorted(os.path.relpath(x, d) for x in f.find(d, dict(o)))
assert go(perm='644') == ['a'], go(perm='644'); assert go(perm=644) == ['a']; assert go(perm='4644') == ['b']
assert go(perm='-022', type='f') == ['c'], go(perm='-022', type='f'); assert go(perm='/022', type='f') == ['c', 'e']; assert go(perm='-4000') == ['b']
assert go(newer=p('b'), type='f') == ['c', 'e']; assert go(newer=p('a'), type='f') == ['b', 'c', 'e']; assert go(newer=p('c'), type='f') == []
assert go(empty=True) == ['a', 'e', 'full/none'], go(empty=True); assert go(empty=True, name='a') == ['a']; assert go(empty=True, type='d') == ['full/none']
for bad in (dict(newer=p('nope')), dict(perm='888'), dict(perm='rwx'), dict(perm='-'), dict(perm='/9')):
    try: f.Finder(dict(bad))
    except ValueError: pass
    else: raise AssertionError(bad)
    assert m.find(d, **bad).startswith('error: '), bad
assert sorted(m.find(d, empty=True, type='f')) == [p('a'), p('e')]
doc = m.find.__doc__; assert all(w in doc for w in ('newer', 'perm', 'empty')), 'not documented'
print('OK')"""
def check(root, reply):
    return all_of(lambda: code(root, CODE, env=SALT), lambda: upstream(root, REPO, "tests/pytests/unit/utils/test_find.py", env=SALT), lambda: (bool(added(root, "tests").strip()), "no test added"))
RESULTS = lambda root, files: py_results(root, files, SALT)
