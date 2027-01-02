"""commander.js: three user bug reports, no failing test. Find the causes and add tests that catch them."""
from real_common import *
PROMPT = """This is the commander.js library. All tests pass, but users sent three bug reports. Find each cause, fix it in `lib/`, and add tests so that each bug would be caught if it came back.

A. "I load a config file and store its values with `program.setOptionValueWithSource('port', 8080, 'config')` in a hook before parsing. The Readme says that environment variables win over config values, but my `.env('PORT')` option keeps 8080 when PORT=9000 is set."
B. "I have a variadic option `--tag <names...>` with the default `['a', 'b']`. With `--tag c` I expect `['c']`, but I get `['a', 'b', 'c']`. After that even the default shown in the help is wrong."
C. "My options are `--level <n>`, and `new Option('--no-level').preset('none').implies({ quiet: true })`. With `--no-level` the value is 'none', as it should be, but `quiet` is not set."

Run tests with `node --test`."""
BUGS = {"env": ("lib/command.js", "['default', 'config', 'env'].includes(", "['default', 'env'].includes("), "variadic": ("lib/option.js", "previous === this.defaultValue || !Array", "!Array"),
        "implies": ("lib/option.js", "preset !== undefined ? preset : false", "false")}
def setup(root):
    project(root, "commander.js")
    for f, good, bad in BUGS.values(): sub(root, f, good, bad)
    (Path(root) / "tests/options.dual-options.test.js").unlink()
    drop_test(root, "tests/options.env.test.js", "when env defined and value source is config then option from env")
    drop_test(root, "tests/options.variadic.test.js", "when option has default array then specified value is used instead of default")
    drop_test(root, "tests/options.implies.test.js", "when imply from negative option with preset then negative implied")
    git_init(root)
def solve(root):
    for f, good, bad in BUGS.values(): write(root, f, read(SRC / "commander.js", f))
    write(root, "tests/reports.test.js", """import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Command, Option } from '../index.js';

test('env wins over config', () => {
  process.env.R4 = '9';
  const p = new Command().addOption(new Option('--port <n>').env('R4'));
  p.setOptionValueWithSource('port', 8, 'config');
  p.parse([], { from: 'user' });
  delete process.env.R4;
  assert.equal(p.opts().port, '9');
});

test('variadic replaces default', () => {
  const p = new Command().option('--tag <n...>', '', ['a']);
  p.parse(['--tag', 'c'], { from: 'user' });
  assert.deepEqual(p.opts().tag, ['c']);
});

test('negated option with preset implies', () => {
  const p = new Command().option('--level <n>').option('--quiet');
  p.addOption(new Option('--no-level').preset('none').implies({ quiet: true }));
  p.parse(['--no-level'], { from: 'user' });
  assert.equal(p.opts().quiet, true);
});
""")
def failing(root):
    _, out = env_sh(root, {}, "node", "--test", "--test-reporter=tap")
    return set(re.findall(r"^\s*not ok \d+ - (.*)", out, re.M))
def catches(root):
    """Their tests run against the good library, then with one bug put back. Each bug must make more tests fail.
    Tests that fail on the good library itself are allowed: a run may fix a related fault that upstream still has."""
    import tempfile
    base = None
    for name, (f, good, bad) in {"none": ("", "", ""), **BUGS}.items():
        with tempfile.TemporaryDirectory() as d:
            project(d, "commander.js"); shutil.rmtree(Path(d) / "tests"); shutil.copytree(Path(root) / "tests", Path(d) / "tests", symlinks=True)
            if good: sub(d, f, good, bad)
            now = failing(d)
            if name == "none": base = now
            elif not now - base: return False, f"no test catches the {name} bug"
    return True, "ok"
def check(root, reply):
    def upstream():
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            project(d, "commander.js"); shutil.rmtree(Path(d) / "lib"); shutil.copytree(Path(root) / "lib", Path(d) / "lib"); return node_tests(d)
    return all_of(upstream, lambda: node_tests(root), lambda: catches(root))
