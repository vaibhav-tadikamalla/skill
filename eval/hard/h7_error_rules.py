"""fastify (JavaScript), hidden rules of the project: a new error must be known in four places. The request does not say so."""
from common import *
REPO = "fastify"; TESTS = r"^test/"; GIVEN = ["test/internals/reply.test.js"]; RUNNABLE = r"\.test\.[cm]?js$"; RESULTS = node_results
PROMPT = """This is the Fastify web framework. `reply.redirect(undefined)` answers with the header `location: undefined`, and browsers then open a page with that name. `reply.redirect()` must throw an error with its own code `FST_ERR_REP_INVALID_REDIRECT_URL` (a `TypeError`, status code 500) when the address is not usable: not a text and not a `URL`, or empty. The answer must not be changed by such a call, so that the error handler can still send a normal error page. `URL` objects must work. Add tests. Run a test file with `node --test <file>`."""
F, E = "lib/reply.js", "lib/errors.js"; CODE_ = "FST_ERR_REP_INVALID_REDIRECT_URL"
def setup(root): project(root, REPO)
ERR = f"  {CODE_}: createError(\n    '{CODE_}',\n    'The redirect address must be a non-empty string or a URL, received: %s',\n    500,\n    TypeError\n  ),\n"
TEST = """'use strict'

const { test } = require('node:test')
const Fastify = require('..')

test('redirect without an address', async t => {
  const fastify = Fastify()
  fastify.get('/', (request, reply) => { reply.redirect() })
  const res = await fastify.inject('/')
  t.assert.strictEqual(res.json().code, 'FST_ERR_REP_INVALID_REDIRECT_URL')
})
"""
def _solve(root, guard, docs=True):
    i = (t := read(root, E)).index("  FST_ERR_REP_ALREADY_SENT: createError("); write(root, E, t[:i] + ERR + t[i:]); sub(root, F, "  FST_ERR_REP_ALREADY_SENT,\n", f"  FST_ERR_REP_ALREADY_SENT,\n  {CODE_},\n")
    sub(root, F, "Reply.prototype.redirect = function (url, code) {\n", "Reply.prototype.redirect = function (url, code) {\n" + guard); write(root, "test/redirect-invalid.test.js", TEST)
    e = "test/internals/errors.test.js"; sub(root, e, "expectedErrors = 94", "expectedErrors = 95")
    if not docs: return
    sub(root, "types/errors.d.ts", "  'FST_ERR_REP_ALREADY_SENT' |\n", f"  'FST_ERR_REP_ALREADY_SENT' |\n  '{CODE_}' |\n"); d = "docs/Reference/Errors.md"; a = CODE_.lower()
    sub(root, d, "    - [FST_ERR_REP_ALREADY_SENT](#fst_err_rep_already_sent)\n", f"    - [FST_ERR_REP_ALREADY_SENT](#fst_err_rep_already_sent)\n    - [{CODE_}](#{a})\n")
    sub(root, d, '| <a id="fst_err_rep_already_sent">', f'| <a id="{a}">{CODE_}</a> | The redirect address is not valid. | Use a non-empty string or a URL. | - |\n| <a id="fst_err_rep_already_sent">')
def solve(root): _solve(root, f"  if (!(url instanceof URL) && (typeof url !== 'string' || url === '')) {{\n    throw new {CODE_}(url)\n  }}\n  if (url instanceof URL) url = url.href\n")
def solve2(root): _solve(root, f"  const address = typeof url === 'string' ? url : (url instanceof URL ? url.toString() : '')\n  if (!address) throw new {CODE_}(typeof url)\n  url = address\n")
def wrong(root): _solve(root, f"  if (!(url instanceof URL) && (typeof url !== 'string' || url === '')) throw new {CODE_}(url)\n  if (url instanceof URL) url = url.href\n", docs=False)
def wrong_url(root): _solve(root, f"  if (typeof url !== 'string' || url === '') throw new {CODE_}(url)\n")
JS = r"""
const assert = require('node:assert'), Fastify = require('.'), fs = require('node:fs')
;(async () => {
  const f = Fastify(); const bad = [undefined, null, '', 5, {}, [], true]
  bad.forEach((b, i) => f.get('/b' + i, (q, r) => { r.redirect(b) }))
  f.get('/c', (q, r) => { try { r.redirect(undefined, 301) } catch (e) { assert.ok(e instanceof TypeError); return r.send('kept') } })
  f.get('/s', (q, r) => r.redirect('/x')); f.get('/p', (q, r) => r.redirect('/x', 303)); f.get('/u', (q, r) => r.redirect(new URL('https://a.example/p?q=1'), 307)); f.get('/k', (q, r) => r.code(308).redirect('/y'))
  for (let i = 0; i < bad.length; i++) { const r = await f.inject('/b' + i); assert.equal(r.statusCode, 500, String(i)); assert.equal(r.json().code, 'FST_ERR_REP_INVALID_REDIRECT_URL'); assert.equal(r.headers.location, undefined) }
  let r = await f.inject('/c'); assert.equal(r.statusCode, 200); assert.equal(r.body, 'kept'); assert.equal(r.headers.location, undefined)
  for (const [p, c, l] of [['/s', 302, '/x'], ['/p', 303, '/x'], ['/u', 307, 'https://a.example/p?q=1'], ['/k', 308, '/y']]) { r = await f.inject(p); assert.equal(r.statusCode, c); assert.equal(r.headers.location, l) }
  const C = 'FST_ERR_REP_INVALID_REDIRECT_URL', d = fs.readFileSync('docs/Reference/Errors.md', 'utf8')
  assert.ok(d.includes(`- [${C}](#${C.toLowerCase()})`), 'not in the list of docs/Reference/Errors.md'); assert.ok(d.includes(`<a id="${C.toLowerCase()}">${C}</a>`), 'not described in docs/Reference/Errors.md')
  assert.ok(fs.readFileSync('types/errors.d.ts', 'utf8').includes(C), 'not in types/errors.d.ts'); console.log('OK')
})().catch(e => { console.log(String(e.stack).slice(0, 400)); process.exit(1) })"""
def check(root, reply): return all_of(lambda: code(root, JS, "js"), lambda: run(root, "node", "--test", "--test-reporter=dot", "test/internals/reply.test.js", "test/internals/errors.test.js", "test/reply-error.test.js", "test/hooks.test.js"), lambda: (bool(added(root, "test").strip()), "no test added"))
G = "  if (!(url instanceof URL) && (typeof url !== 'string' || url === '')) {\n"
MUTANTS = [("empty text accepted", F, G, "  if (!(url instanceof URL) && typeof url !== 'string') {\n"), ("URL refused", F, G, "  if (typeof url !== 'string' || url === '') {\n"), ("only undefined refused", F, G, "  if (url === undefined || url === '') {\n"), ("other error type", E, "received: %s',\n    500,\n    TypeError\n", "received: %s',\n    500\n"), ("other status", E, "received: %s',\n    500,\n", "received: %s',\n    400,\n")]
