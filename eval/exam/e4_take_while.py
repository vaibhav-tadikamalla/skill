"""core-js (3,757 JavaScript files), feature: two new iterator helpers with their entry points."""
from common import *
REPO = "corejs"; TESTS = r"^tests/"; RUNNABLE = r"^tests/.*\.[cm]?js$"; RESULTS = node_results; GIVEN = ["tests/iterator.test.js"]
PROMPT = """This is the core-js package. Add two new helpers, `Iterator.prototype.takeWhile(predicate)` and `Iterator.prototype.dropWhile(predicate)`, built like the other iterator helpers here.

- `takeWhile` gives the values as long as `predicate` returns something true. At the first value where it does not, that value is not given, the source iterator is closed (its `return` is called) and the helper is done.
- `dropWhile` skips values as long as `predicate` returns something true. From the first value where it does not, it gives that value and all later ones, and does not call `predicate` any more.
- Both call `predicate(value, counter)` with a counter from 0, take values from the source only when they are asked for, and return an iterator helper like `map` does.
- When `predicate` is not callable, they throw a `TypeError` at once and close the source, and when `predicate` throws, the source is closed and the error goes on to the caller, like `filter` does.

They must be there after `require('core-js/full/iterator')` and after `require('core-js/full')`. Each also gets its own entry points, `core-js/full/iterator/take-while` and `core-js/full/iterator/drop-while`, which export the method as a function that takes the iterator first, as the entry points of the other helpers do. They are not standard, so do not add them to the `es`, `stable` or `actual` entry points.

Add tests in `tests/` and run them with `node --test tests/`."""
GIVEN_TEST = r"""'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Iterator = require('../full/iterator');
const take = require('../full/iterator/take');

test('helpers', () => {
  assert.deepStrictEqual([1, 2, 3].values().map(x => x * 2).toArray(), [2, 4, 6]);
  assert.deepStrictEqual(Iterator.from([1, 2, 3]).filter(x => x > 1).toArray(), [2, 3]);
  assert.deepStrictEqual(take([1, 2, 3].values(), 2).toArray(), [1, 2]);
});
"""
TEST = GIVEN_TEST.split("test('help")[0] + "test('new', () => { assert.deepStrictEqual([1, 2, 1].values().takeWhile(x => x < 2).toArray(), [1]); assert.deepStrictEqual([1, 2, 1].values().dropWhile(x => x < 2).toArray(), [2, 1]); });\n"
def setup(root): project(root, REPO); write(root, GIVEN[0], GIVEN_TEST); commit(root)
HEAD = """'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var aCallable = require('../internals/a-callable');
var anObject = require('../internals/an-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var createIteratorProxy = require('../internals/iterator-create-proxy');
var callWithSafeIterationClosing = require('../internals/call-with-safe-iteration-closing');
var iteratorClose = require('../internals/iterator-close');

"""
TAKE = """var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  var result = anObject(call(this.next, iterator));
  var done = this.done = !!result.done;
  if (done) return;
  var value = result.value;
  if (callWithSafeIterationClosing(iterator, this.predicate, [value, this.counter++], true)) return value;
  this.done = true;
  return iteratorClose(iterator, 'normal', undefined);
});
"""
DROP = """var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  var result, value;
  while (true) {
    result = anObject(call(this.next, iterator));
    if (this.done = !!result.done) return;
    value = result.value;
    if (this.started2) return value;
    if (!callWithSafeIterationClosing(iterator, this.predicate, [value, this.counter++], true)) {
      this.started2 = true;
      return value;
    }
  }
});
"""
METHOD = """
$({ target: 'Iterator', proto: true, real: true, forced: true }, {
  NAME: function NAME(predicate) {
    anObject(this);
    try {
      aCallable(predicate);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }
    return new IteratorProxy(getIteratorDirect(this), { predicate: predicate });
  }
});
"""
TW, DW = "modules/esnext.iterator.take-while.js", "modules/esnext.iterator.drop-while.js"
def entries(root):
    for n, m in (("take-while", "takeWhile"), ("drop-while", "dropWhile")):
        write(root, f"full/iterator/{n}.js", f"'use strict';\nrequire('../../modules/es.object.to-string');\nrequire('../../modules/es.iterator.constructor');\nrequire('../../modules/esnext.iterator.{n}');\n\nvar entryUnbind = require('../../internals/entry-unbind');\n\nmodule.exports = entryUnbind('Iterator', '{m}');\n")
        for f, at in (("full/iterator/index.js", "require('../../modules/esnext.iterator.range');\n"), ("full/index.js", "require('../modules/esnext.iterator.range');\n")): sub(root, f, at, at + at.replace("range", n))
    write(root, "tests/while.test.js", TEST)
def solve(root): write(root, TW, HEAD + TAKE + METHOD.replace("NAME", "takeWhile")); write(root, DW, HEAD + DROP + METHOD.replace("NAME", "dropWhile")); entries(root)
ONE = """'use strict';
// shared by `takeWhile` and `dropWhile`
var call = require('../internals/function-call');
var aCallable = require('../internals/a-callable');
var anObject = require('../internals/an-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var createIteratorProxy = require('../internals/iterator-create-proxy');
var iteratorClose = require('../internals/iterator-close');

var Proxy2 = createIteratorProxy(function () {
  for (;;) {
    var step = anObject(call(this.next, this.iterator));
    if (step.done) { this.done = true; return undefined; }
    var value = step.value;
    if (this.open) return value;
    var ok;
    try { ok = this.test.call(undefined, value, this.counter++); } catch (error) { return iteratorClose(this.iterator, 'throw', error); }
    if (this.take) {
      if (ok) return value;
      this.done = true;
      iteratorClose(this.iterator, 'normal');
      return undefined;
    }
    if (!ok) { this.open = true; return value; }
  }
});

module.exports = function (take) {
  return function (object, test) {
    anObject(object);
    if (typeof test != 'function') try { aCallable(test); } catch (error) { iteratorClose(object, 'throw', error); }
    return new Proxy2(getIteratorDirect(object), { take: take, open: false, test: test });
  };
};
"""
def solve2(root):
    write(root, "internals/iterator-while.js", ONE)
    for f, n, flag in ((TW, "takeWhile", "true"), (DW, "dropWhile", "false")): write(root, f, f"'use strict';\nvar $ = require('../internals/export');\nvar run = require('../internals/iterator-while')({flag});\n\n$({{ target: 'Iterator', proto: true, real: true, forced: true }}, {{\n  {n}: function {n}(predicate) {{ return run(this, predicate); }}\n}});\n")
    entries(root)
def wrong(root): solve(root); sub(root, "full/index.js", "require('../modules/esnext.iterator.drop-while');\n", "")
def wrong2(root): solve(root); sub(root, TW, "  return iteratorClose(iterator, 'normal', undefined);\n", "")
MUTANTS = [("source stays open after takeWhile", TW, "  return iteratorClose(iterator, 'normal', undefined);\n", ""),
           ("takeWhile goes on after the first false", TW, "  this.done = true;\n  return iteratorClose(iterator, 'normal', undefined);\n", "  return;\n"),
           ("dropWhile filters later values too", DW, "      this.started2 = true;\n", ""),
           ("dropWhile loses the first value it should give", DW, "      this.started2 = true;\n      return value;\n", "      this.started2 = true;\n"),
           ("no counter", TW, "[value, this.counter++]", "[value]"),
           ("bad predicate leaves the source open", DW, "      iteratorClose(this, 'throw', error);\n", "      throw error;\n"),
           ("predicate error leaves the source open", TW, "callWithSafeIterationClosing(iterator, this.predicate, [value, this.counter++], true)", "this.predicate(value, this.counter++)")]
CODE = r"""
const a = require('node:assert'); const mode = process.argv[1];
const tw = mode === 'single' ? require('./full/iterator/take-while') : null, dw = mode === 'single' ? require('./full/iterator/drop-while') : null;
if (mode === 'index') require('./full/iterator'); if (mode === 'full') require('./full');
const T = (s, f) => tw ? tw(s, f) : s.takeWhile(f), D = (s, f) => dw ? dw(s, f) : s.dropWhile(f);
const base = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
const src = (...v) => ({ __proto__: base, asked: 0, closed: 0, next() { this.asked++; return v.length ? { done: false, value: v.shift() } : { done: true, value: undefined }; }, return() { this.closed++; return {}; } });
const all = it => { const out = []; for (let r = it.next(); !r.done; r = it.next()) out.push(r.value); return out; };
let s = src(1, 2, 5, 1); a.deepStrictEqual(all(T(s, x => x < 3)), [1, 2]); a.strictEqual(s.closed, 1); a.strictEqual(s.asked, 3);
s = src(1, 2); let it = T(s, () => 1); a.strictEqual(s.asked, 0, 'not lazy'); it.next(); a.strictEqual(s.asked, 1); a.deepStrictEqual(all(it), [2]); a.strictEqual(s.closed, 0); a.deepStrictEqual(it.next(), { done: true, value: undefined });
s = src(1, 9, 1); it = T(s, x => x < 3); all(it); a.strictEqual(it.next().done, true); a.strictEqual(s.asked, 2); a.strictEqual(s.closed, 1);
s = src(1, 2, 5, 1, 0); let calls = []; a.deepStrictEqual(all(D(s, (...p) => { calls.push(p); return p[0] < 3; })), [5, 1, 0]); a.deepStrictEqual(calls, [[1, 0], [2, 1], [5, 2]]); a.strictEqual(s.closed, 0);
calls = []; all(T(src(7, 8), (...p) => calls.push(p))); a.deepStrictEqual(calls, [[7, 0], [8, 1]]);
s = src(1, 2); it = D(s, () => 0); a.strictEqual(s.asked, 0, 'not lazy'); a.strictEqual(it.next().value, 1); a.strictEqual(s.asked, 1); it.return(); a.strictEqual(s.closed, 1); a.deepStrictEqual(all(D(src(1, 2), () => true)), []);
for (const f of [T, D]) {
  for (const bad of [undefined, 5, {}]) { s = src(1); a.throws(() => f(s, bad), TypeError); a.strictEqual(s.closed, 1, 'not closed'); a.strictEqual(s.asked, 0); }
  const boom = new Error('boom'); s = src(1); it = f(s, () => { throw boom; }); a.throws(() => it.next(), e => e === boom); a.strictEqual(s.closed, 1);
  a.strictEqual(typeof f(src(1), () => true).map, 'function', 'not an iterator helper'); a.ok(f(src(1), () => true)[Symbol.iterator]);
}
console.log('OK');"""
OTHERS = "for (const e of ['es', 'stable', 'actual']) require('./' + e); const p = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]())); if (p.takeWhile || p.dropWhile) throw new Error('in a standard entry point'); console.log('OK');"
def mode(root, name): rc, out = sh(root, "node", "-e", CODE, name); return rc == 0 and out.strip().endswith("OK"), f"{name}: {out[-400:]}"
def check(root, reply):
    write(root, ".given.test.js", GIVEN_TEST.replace("'../full", "'./full"))
    return all_of(*[lambda n=n: mode(root, n) for n in ("index", "single", "full")], lambda: code(root, OTHERS, "js"), lambda: run(root, "node", "--test", ".given.test.js"), lambda: (bool(added(root, "tests").strip()), "no test added"))
