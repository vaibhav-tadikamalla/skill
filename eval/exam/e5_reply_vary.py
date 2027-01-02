"""fastify (JavaScript, 33 files in lib), feature: reply.vary()."""
from common import *
REPO = "fastify"; TESTS = r"^test/"; GIVEN = ["test/reply-vary.test.js", "test/internals/reply.test.js"]; RUNNABLE = r"\.test\.[cm]?js$"; RESULTS = node_results
PROMPT = """This is the Fastify web framework. Add `reply.vary(field)`, so that a handler, a hook or a plugin can say that the answer depends on a request header, without destroying what others said before.

- `field` is a header name or an array of header names. It is added to the `vary` header of the answer. `reply.vary('Origin').vary(['Accept', 'Accept-Encoding'])` sends `vary: Origin, Accept, Accept-Encoding`.
- A name that is already in the header is not added again, and upper and lower case do not matter. The first spelling stays.
- What is already in `vary` is kept, no matter if it was set with `reply.header()` as a text (`'Origin, Accept'`) or as an array (`['Origin', 'Accept']`), or directly on `reply.raw`. After `reply.vary()` the header is one text.
- `*` means that the answer depends on everything. Once `*` is given or already there, the header is only `*`, and stays so.
- It returns `reply`, like `reply.header()`.
- When `field` is not a non-empty text or an array of such texts, it throws the error `FST_ERR_REP_INVALID_VARY_FIELD` (a `TypeError` with status code 500), and the header stays as it was. An empty array is fine and changes nothing.

Add the types, describe the method in `docs/Reference/Reply.md` and the error in `docs/Reference/Errors.md`, and add tests. Run a test file with `node --test <file>`."""
F = "lib/reply.js"
GIVEN_TEST = """'use strict'

const { test } = require('node:test')
const Fastify = require('..')

test('vary header set by hand', async t => {
  const fastify = Fastify()
  fastify.get('/', (request, reply) => { reply.header('vary', 'Origin').send('ok') })
  const res = await fastify.inject('/')
  t.assert.strictEqual(res.headers.vary, 'Origin')
})
"""
def setup(root): project(root, REPO); write(root, "test/reply-vary.test.js", GIVEN_TEST); commit(root)
AT = "Reply.prototype.headers = function (headers) {\n"
METHOD = """Reply.prototype.vary = function (field) {
  const fields = Array.isArray(field) ? field : [field]
  for (const name of fields) {
    if (typeof name !== 'string' || name.trim() === '') throw new FST_ERR_REP_INVALID_VARY_FIELD()
  }
  const current = this.getHeader('vary')
  const names = current === undefined ? [] : String(current).split(',').map(n => n.trim()).filter(Boolean)
  const seen = new Set(names.map(n => n.toLowerCase()))
  for (const name of fields.flatMap(f => f.split(',')).map(f => f.trim())) {
    if (name === '' || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    names.push(name)
  }
  if (names.length === 0) return this
  this[kReplyHeaders].vary = seen.has('*') ? '*' : names.join(', ')
  return this
}

"""
ERR = "  FST_ERR_REP_INVALID_VARY_FIELD: createError(\n    'FST_ERR_REP_INVALID_VARY_FIELD',\n    'The field of reply.vary() must be a non-empty string or an array of them',\n    500,\n    TypeError\n  ),\n"
def around(root):
    t = read(root, "lib/errors.js"); i = t.index("  FST_ERR_REP_ALREADY_SENT: createError("); write(root, "lib/errors.js", t[:i] + ERR + t[i:])
    sub(root, F, "  FST_ERR_REP_ALREADY_SENT,\n", "  FST_ERR_REP_ALREADY_SENT,\n  FST_ERR_REP_INVALID_VARY_FIELD,\n")
    t = read(root, "types/reply.d.ts"); i = t.index("  removeHeader(key"); write(root, "types/reply.d.ts", t[:i] + "  vary(field: string | readonly string[]): this;\n" + t[i:])
    sub(root, "types/errors.d.ts", "  'FST_ERR_REP_ALREADY_SENT' |\n", "  'FST_ERR_REP_ALREADY_SENT' |\n  'FST_ERR_REP_INVALID_VARY_FIELD' |\n")
    write(root, "docs/Reference/Reply.md", read(root, "docs/Reference/Reply.md") + "\n### .vary(field)\n\nAdds header names to `vary`.\n"); write(root, "docs/Reference/Errors.md", read(root, "docs/Reference/Errors.md") + "\nFST_ERR_REP_INVALID_VARY_FIELD: bad field\n")
    e = "test/internals/errors.test.js"; t = read(root, e)
    import re; n = len(re.findall(r"^  FST_\w+: createError\(", read(BASE / REPO, "lib/errors.js"), re.M)); write(root, e, t.replace(f"expectedErrors = {n}", f"expectedErrors = {n + 1}"))
    write(root, "test/vary-new.test.js", GIVEN_TEST.replace("reply.header('vary', 'Origin')", "reply.vary('Origin')"))
def solve(root): sub(root, F, AT, METHOD + AT); around(root)
METHOD2 = """Reply.prototype.vary = function (field) {
  const list = [].concat(field)
  if (!list.every(f => typeof f === 'string' && f.trim().length > 0)) {
    throw new FST_ERR_REP_INVALID_VARY_FIELD()
  }
  let header = this.getHeader('vary') ?? ''
  if (Array.isArray(header)) header = header.join(', ')
  const has = name => header.toLowerCase().split(/\\s*,\\s*/).includes(name.toLowerCase())
  for (const name of list) {
    if (name === '*' || has('*')) { header = '*'; break }
    if (!has(name)) header = header ? `${header}, ${name}` : name
  }
  return header ? this.header('vary', header) : this
}

"""
def solve2(root): sub(root, F, AT, METHOD2 + AT); around(root)
def wrong(root): solve(root); sub(root, F, "const current = this.getHeader('vary')", "const current = this[kReplyHeaders].vary")
def wrong2(root): solve(root); sub(root, F, "seen.has(name.toLowerCase())) continue", "names.includes(name)) continue")
MUTANTS = [("case matters", F, "seen.has(name.toLowerCase())) continue", "names.includes(name)) continue"),
           ("star is one name of many", F, "seen.has('*') ? '*' : names.join(', ')", "names.join(', ')"),
           ("header of reply.raw is lost", F, "const current = this.getHeader('vary')", "const current = this[kReplyHeaders].vary"),
           ("earlier fields are lost", F, "const names = current === undefined ? []", "const names = current !== null ? []"),
           ("empty text accepted", F, "typeof name !== 'string' || name.trim() === ''", "typeof name !== 'string'"),
           ("only the first bad name is checked", F, "  for (const name of fields) {\n    if (typeof name", "  for (const name of fields.slice(0, 1)) {\n    if (typeof name")]
CODE = r"""
const a = require('node:assert'); const Fastify = require('.'); const { errorCodes } = Fastify;
const go = async fn => { const f = Fastify(); let err; f.get('/', (q, r) => { try { fn(r, q) } catch (e) { err = e } r.send('ok') }); const res = await f.inject('/'); await f.close(); return [res.headers.vary, err]; };
const is = async (fn, want, at) => { const [v, e] = await go(fn); a.ifError(e); a.deepStrictEqual(v, want, at + ' got ' + v); };
(async () => {
  await is(r => { a.strictEqual(r.vary('Origin'), r); r.vary(['Accept', 'Accept-Encoding']) }, 'Origin, Accept, Accept-Encoding', 'basic');
  await is(r => r.vary('Origin').vary('origin').vary(['ORIGIN', 'Accept', 'accept']), 'Origin, Accept', 'doubles');
  await is(r => r.header('Vary', 'Origin, Accept').vary('accept').vary('X-A'), 'Origin, Accept, X-A', 'text before');
  await is(r => r.header('vary', ['Origin', 'Accept']).vary('accept').vary('X-A'), 'Origin, Accept, X-A', 'array before');
  await is(r => { r.raw.setHeader('Vary', 'Origin'); r.vary('X-A') }, 'Origin, X-A', 'raw before');
  await is(r => r.vary('Origin').vary('*').vary('Accept'), '*', 'star'); await is(r => r.header('vary', '*').vary('Accept'), '*', 'star before'); await is(r => r.vary(['Accept', '*']), '*', 'star in array');
  await is(r => r.vary([]), undefined, 'empty array'); await is(r => r.vary('Origin').vary([]), 'Origin', 'empty array after');
  for (const bad of [undefined, null, 5, {}, '', ['Accept', 5], ['Accept', '']]) {
    const [v, e] = await go(r => r.vary('Origin').vary(bad)); a.strictEqual(e && e.code, 'FST_ERR_REP_INVALID_VARY_FIELD', JSON.stringify(bad)); a.ok(e instanceof TypeError); a.strictEqual(e.statusCode, 500); a.strictEqual(v, 'Origin', 'changed by ' + JSON.stringify(bad));
  }
  a.strictEqual(typeof errorCodes.FST_ERR_REP_INVALID_VARY_FIELD, 'function');
  const f = Fastify(); f.addHook('onRequest', async (q, r) => { r.vary('Origin') }); f.get('/', async (q, r) => { r.vary('Accept'); return 'x' }); a.strictEqual((await f.inject('/')).headers.vary, 'Origin, Accept'); await f.close();
  console.log('OK');
})().catch(e => { console.error(e.message); process.exit(1) })"""
def words(root):
    for f, w in (("types/reply.d.ts", "vary("), ("docs/Reference/Reply.md", "vary("), ("docs/Reference/Errors.md", "FST_ERR_REP_INVALID_VARY_FIELD")):
        if w not in read(root, f): return False, f"{w} is missing in {f}"
    return True, "ok"
def up(root, *files):
    with tempfile.TemporaryDirectory(dir=WORK) as d:
        shutil.copytree(root, d, dirs_exist_ok=True, symlinks=True, ignore=shutil.ignore_patterns(".git")); shutil.rmtree(Path(d) / "test"); shutil.copytree(BASE / REPO / "test", Path(d) / "test")
        return run(d, "node", "--test", *files)
def check(root, reply):
    return all_of(lambda: code(root, CODE, "js"), lambda: words(root), lambda: up(root, "test/internals/reply.test.js", "test/reply-error.test.js", "test/helper.js", "test/decorator.test.js"), lambda: (bool(added(root, "test").strip()), "no test added"))
