"""fastify (JavaScript, 33 files in lib), two user reports, no failing test."""
from common import *
REPO = "fastify"; TESTS = r"^test/"; GIVEN = ["test/content-parser.test.js", "test/custom-parser.1.test.js", "test/trust-proxy.test.js"]; RUNNABLE = r"\.test\.[cm]?js$"; RESULTS = node_results
PROMPT = """This is the Fastify web framework. All tests pass, but two users sent reports. Find each cause and fix it, and add tests so that each bug would be caught if it came back.

A. "I have two plugins, registered one after the other, each with its own routes. The second one has a content type parser for `*`, and it took every upload. Since the first plugin has its own parser for `/^image\\//`, a PNG sent to a route of the second plugin is refused with status 415."
B. "We run with `trustProxy: true` behind several proxies. With the header `x-forwarded-host: a.com, b.com`, `request.host` is `b.com`, good. Now there is one more proxy, the header is `a.com, b.com, c.com`, and `request.host` became `b.com, c.com`. The same happens with `x-forwarded-proto` and `request.protocol`."

Run a test file with `node --test <file>`."""
C, R = "lib/content-type-parser.js", "lib/request.js"
BUGS = {"A": (C, "contentTypeParser.parserRegExpList = c.parserRegExpList.slice()", "contentTypeParser.parserRegExpList = c.parserRegExpList"), "B": (R, "const lastIndex = headerValue.lastIndexOf(',')", "const lastIndex = headerValue.indexOf(',')")}
DROP = []
def setup(root):
    project(root, REPO); [sub(root, *b) for b in BUGS.values()]; [js_drop(root, *d) for d in DROP]; commit(root)
def js_drop(root, rel, title):
    """Removes one top-level test('title', ...) that ends with a line `})`."""
    t = read(root, rel); i = t.index(f"test('{title}'"); j = t.index("\n})\n", i) + 4; write(root, rel, t[:i] + t[j:].lstrip("\n"))
TEST = """'use strict'

const { test } = require('node:test')
const Fastify = require('..')

test('three proxies', async t => {
  const fastify = Fastify({ trustProxy: true })
  fastify.get('/', async request => request.host)
  const res = await fastify.inject({ url: '/', headers: { 'x-forwarded-host': 'a, b, c' } })
  t.assert.strictEqual(res.body, 'c')
})
"""
def solve(root): [write(root, f, read(BASE / REPO, f)) for f in (C, R)]; write(root, "test/two-reports.test.js", TEST)
def solve2(root):
    sub(root, C, BUGS["A"][2], "contentTypeParser.parserRegExpList = [...c.parserRegExpList]"); t = read(root, R); i = t.index("  const lastIndex = headerValue.indexOf(',')"); j = t.index("}\n", i); write(root, R, t[:i] + "  return headerValue.split(',').pop().trim()\n" + t[j:]); write(root, "test/two-reports.test.js", TEST)
def wrong(root): solve(root); sub(root, *BUGS["A"])
MUTANTS = [(f"bug {k}", *v) for k, v in BUGS.items()]
CODE = r"""
const a = require('node:assert'); const Fastify = require('.');
const raw = tag => (q, p, done) => { p.resume(); p.on('end', () => done(null, tag)) };
(async () => {
  const f = Fastify(); f.addContentTypeParser(/^audio\//, raw('root'));
  f.register(async i => { i.addContentTypeParser(/^image\//, raw('one')); i.post('/one', async q => q.body) });
  f.register(async i => { i.addContentTypeParser('*', raw('two')); i.post('/two', async q => q.body) });
  f.register(async i => { i.post('/three', async q => q.body) }); f.post('/', async q => q.body);
  const go = async (url, type) => { const r = await f.inject({ method: 'POST', url, payload: 'x', headers: { 'content-type': type } }); return r.statusCode === 200 ? r.body : r.statusCode };
  for (const [u, t, want] of [['/one', 'image/png', 'one'], ['/two', 'image/png', 'two'], ['/three', 'image/png', 415], ['/', 'image/png', 415], ['/one', 'audio/ogg', 'root'], ['/two', 'audio/ogg', 'root'], ['/two', 'video/x', 'two'], ['/one', 'video/x', 415]]) a.strictEqual(await go(u, t), want, u + ' ' + t);
  await f.close();
  const g = Fastify({ trustProxy: true }); g.get('/', async q => [q.host, q.protocol, q.hostname]);
  for (const [v, w] of [['a.com', 'a.com'], ['a.com, b.com', 'b.com'], ['a.com, b.com, c.com', 'c.com'], ['a.com,b.com,c.com , d.com:80 ', 'd.com:80']]) a.strictEqual((await g.inject({ url: '/', headers: { 'x-forwarded-host': v } })).json()[0], w, v);
  a.strictEqual((await g.inject({ url: '/', headers: { 'x-forwarded-proto': 'http, http, https' } })).json()[1], 'https'); await g.close();
  console.log('OK');
})().catch(e => { console.error(e.message); process.exit(1) })"""
def up(root, *files):
    with tempfile.TemporaryDirectory(dir=WORK) as d:
        shutil.copytree(root, d, dirs_exist_ok=True, symlinks=True, ignore=shutil.ignore_patterns(".git")); shutil.rmtree(Path(d) / "test"); shutil.copytree(BASE / REPO / "test", Path(d) / "test")
        return run(d, "node", "--test", *files)
def check(root, reply): return all_of(lambda: code(root, CODE, "js"), lambda: up(root, *GIVEN, "test/internals/request.test.js", "test/internals/content-type-parser.test.js", "test/custom-parser.3.test.js"), lambda: (bool(added(root, "test").strip()), "no test added"))
