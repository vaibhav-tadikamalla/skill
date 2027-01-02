"""core-js (3,757 JavaScript files), the same fault in many places: async iterator helpers leave the source open."""
from common import *
REPO = "corejs"; TESTS = r"^tests/"; GIVEN = ["tests/iterator-helpers.test.js"]; RUNNABLE = r"^tests/.*\.[cm]?js$"; RESULTS = node_results
PROMPT = """This is the core-js package. When an iterator helper gets a bad argument, for example `iterator.map(5)` or `iterator.take(-1)`, it throws, and it first closes the iterator it was called on by calling its `return` method, so that files and connections are not left open. The normal `Iterator.prototype` methods do that. The `AsyncIterator.prototype` methods throw the same errors but leave the source open.

Make every `AsyncIterator.prototype` method that checks an argument close its source in that case. `return` is called exactly once, on the source itself. The caller still gets the same error, thrown at once as today, also when there is no `return` method, when `return` throws or when its promise is rejected (that rejection must not show up as an unhandled rejection). Nothing else changes.

Add tests in `tests/` and run them with `node --test tests/`."""
GIVEN_TEST = r"""'use strict';
const test = require('node:test');
const assert = require('node:assert');
require('../full/iterator');
require('../full/async-iterator');

const source = (...values) => {
  const it = { __proto__: AsyncIterator.prototype, closed: 0, async next() { return values.length ? { done: false, value: values.shift() } : { done: true, value: undefined }; }, async return() { this.closed++; return {}; } };
  return it;
};

test('async helpers work on values', async () => {
  assert.deepStrictEqual(await source(1, 2, 3).map(x => x * 2).toArray(), [2, 4, 6]);
  assert.deepStrictEqual(await source(1, 2, 3).filter(x => x > 1).toArray(), [2, 3]);
  assert.deepStrictEqual(await source(1, 2, 3).drop(1).take(1).toArray(), [2]);
  assert.strictEqual(await source(1, 2, 3).reduce((a, b) => a + b), 6);
});

test('bad arguments throw', () => {
  for (const name of ['map', 'filter', 'flatMap', 'some', 'every', 'find', 'forEach', 'reduce']) assert.throws(() => source(1)[name](5), TypeError);
  for (const name of ['take', 'drop']) assert.throws(() => source(1)[name](-1), RangeError);
});
"""
TEST = GIVEN_TEST.split("test('async")[0] + "test('map closes', () => { const s = source(1); assert.throws(() => s.map(5), TypeError); assert.strictEqual(s.closed, 1); });\n"
def setup(root): project(root, REPO); write(root, GIVEN[0], GIVEN_TEST); commit(root)
HELP = "internals/async-iterator-close-early.js"
HELPER = """'use strict';
var call = require('../internals/function-call');
var getBuiltIn = require('../internals/get-built-in');
var getMethod = require('../internals/get-method');

// closes the source after a failed check of an argument, the original error wins over any error of `return`
module.exports = function (iterator, error) {
  try {
    var returnMethod = getMethod(iterator, 'return');
    if (returnMethod !== undefined) getBuiltIn('Promise').resolve(call(returnMethod, iterator)).then(undefined, function () { /* empty */ });
  } catch (error2) { /* empty */ }
  throw error;
};
"""
REQ = "var closeEarly = require('../internals/async-iterator-close-early');\n"
def places(root):
    """Every file with a check, and the line that checks."""
    out = []
    for n in ("filter", "flat-map", "reduce"): out.append((f"modules/esnext.async-iterator.{n}.js", {"filter": "aCallable(predicate);", "flat-map": "aCallable(mapper);", "reduce": "aCallable(reducer);"}[n]))
    out.append(("internals/async-iterator-map.js", "aCallable(mapper);"))
    return out + [(f"modules/esnext.async-iterator.{n}.js", None) for n in ("take", "drop")]
LIMIT = "    var remaining = toPositiveInteger(notANaN(+limit));\n"
ITER = ("internals/async-iterator-iteration.js", "    if (MAPPING || !IS_TO_ARRAY) aCallable(fn);\n")
def solve(root, closer="closeEarly(this, error)", iter_closer="closeEarly(object, error)", helper=HELPER, skip=()):
    write(root, HELP, helper)
    for f, line in places(root):
        if f in skip: continue
        t = read(root, f); assert t.startswith("'use strict';\n"); write(root, f, t.replace("'use strict';\n", "'use strict';\n" + REQ, 1))
        if line: sub(root, f, line + "\n", f"try {{ {line} }} catch (error) {{ {closer}; }}\n")
        else: sub(root, f, LIMIT, f"    var remaining;\n    try {{ remaining = toPositiveInteger(notANaN(+limit)); }} catch (error) {{ {closer}; }}\n")
    f, line = ITER
    if f not in skip: t = read(root, f); write(root, f, t.replace("'use strict';\n", "'use strict';\n" + REQ, 1)); sub(root, f, line, f"    if (MAPPING || !IS_TO_ARRAY) try {{\n      aCallable(fn);\n    }} catch (error) {{\n      if ($resolve) throw error;\n      {iter_closer};\n    }}\n")
    write(root, "tests/close.test.js", TEST)
HELPER2 = """'use strict';
var closeAsyncIteration = require('../internals/async-iterator-close');
var noop = function () { /* empty */ };

module.exports = function (iterator, error) {
  closeAsyncIteration(iterator, noop, error, noop);
  throw error;
};
"""
def solve2(root): solve(root, closer="return closeEarly(this, error)", iter_closer="return closeEarly(object, error)", helper=HELPER2)
def wrong(root): solve(root, skip=("modules/esnext.async-iterator.drop.js",))
def wrong2(root): solve(root, helper=HELPER.replace(".then(undefined, function () { /* empty */ })", ""))
def wrong3(root): solve(root, skip=(ITER[0],))
OFF = "return; /* not closed */ "
MUTANTS = [("return called on nothing", HELP, "call(returnMethod, iterator)", "call(returnMethod, undefined)"),
           ("error of return wins", HELP, "  } catch (error2) { /* empty */ }\n", "  } catch (error2) { throw error2; }\n"),
           ("rejected return is unhandled", HELP, ".then(undefined, function () { /* empty */ })", ""),
           ("drop stays open", "modules/esnext.async-iterator.drop.js", "closeEarly(this, error);", "throw error;"),
           ("flatMap stays open", "modules/esnext.async-iterator.flat-map.js", "closeEarly(this, error);", "throw error;"),
           ("reduce stays open", "modules/esnext.async-iterator.reduce.js", "closeEarly(this, error);", "throw error;"),
           ("some, every, find and forEach stay open", ITER[0], "closeEarly(object, error);", "throw error;")]
CODE = r"""
require('./full/async-iterator'); require('./full/array/from-async');
const a = require('node:assert'); let bad = null; process.on('unhandledRejection', e => { bad = e; });
const make = ret => { const s = { __proto__: AsyncIterator.prototype, n: 0, self: 0, i: 0, async next() { return this.i < 3 ? { done: false, value: ++this.i } : { done: true }; } };
  if (ret) s.return = function () { s.n++; if (this === s) s.self++; return ret(); }; return s; };
const boom = new Error('from return'), limit = new Error('from limit');
const cases = []; for (const m of ['map', 'filter', 'flatMap', 'some', 'every', 'find', 'forEach', 'reduce']) for (const v of [5, undefined, {}]) cases.push([m, v, TypeError]);
for (const m of ['take', 'drop']) { cases.push([m, -1, RangeError], [m, NaN, RangeError], [m, undefined, RangeError], [m, { valueOf() { throw limit; } }, limit]); }
const thrown = (s, m, v) => { try { s[m](v); } catch (e) { return e; } throw new Error(m + ' did not throw at once'); };
(async () => {
  for (const [m, v, want] of cases) for (const [name, ret] of [['ok', () => Promise.resolve({})], ['none', null], ['throws', () => { throw boom; }], ['rejects', () => Promise.reject(boom)]]) {
    const s = make(ret), e = thrown(s, m, v), at = m + ' ' + name;
    if (want === limit) a.strictEqual(e, limit, at); else a.ok(e instanceof want, at + ' ' + e);
    if (ret) { a.strictEqual(s.n, 1, at + ': closed ' + s.n + ' times'); a.strictEqual(s.self, 1, at + ': wrong this'); }
  }
  await new Promise(r => setTimeout(r, 30)); a.strictEqual(bad, null, 'unhandled rejection');
  const ok = () => make(async () => ({}));
  let s = ok(); a.deepStrictEqual(await s.map(x => x * 2).toArray(), [2, 4, 6]); a.strictEqual(s.n, 0);
  s = ok(); a.deepStrictEqual(await s.filter(x => x > 1).toArray(), [2, 3]); a.strictEqual(s.n, 0);
  s = ok(); a.deepStrictEqual(await s.drop(1).toArray(), [2, 3]); a.strictEqual(s.n, 0);
  s = ok(); a.deepStrictEqual(await s.take(2).toArray(), [1, 2]); a.strictEqual(s.n, 1);
  s = ok(); a.deepStrictEqual(await s.flatMap(x => [x, x]).toArray(), [1, 1, 2, 2, 3, 3]); a.strictEqual(s.n, 0);
  s = ok(); a.strictEqual(await s.some(x => x === 2), true); a.strictEqual(s.n, 1); s = ok(); a.strictEqual(await s.every(x => x > 0), true); a.strictEqual(s.n, 0);
  s = ok(); a.strictEqual(await s.find(x => x === 2), 2); s = ok(); a.strictEqual(await s.reduce((x, y) => x + y), 6); s = ok(); a.strictEqual(await s.reduce((x, y) => x + y, 4), 10);
  s = ok(); let sum = 0; await s.forEach(x => { sum += x; }); a.strictEqual(sum, 6);
  a.deepStrictEqual(await Array.fromAsync([1, 2], x => x + 1), [2, 3]);
  console.log('OK');
})().catch(e => { console.error(e.message); process.exit(1); });"""
def check(root, reply):
    write(root, ".given.test.js", GIVEN_TEST.replace("'../full", "'./full"))
    return all_of(lambda: code(root, CODE, "js"), lambda: run(root, "node", "--test", ".given.test.js"), lambda: (bool(added(root, "tests").strip()), "no test added"))
