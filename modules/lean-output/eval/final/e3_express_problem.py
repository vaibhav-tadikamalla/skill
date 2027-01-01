"""express: a new response helper for error answers."""
from real_common import *
KIND, REPO = "js", "express"
PROMPT = """This is the express library. Add `res.problem(status, [details])`, which sends an error answer as `application/problem+json` (RFC 9457). Rules:
1. The body is `{ type: 'about:blank', title: <the standard text of the status code>, status, ...details }`. `details` may replace `type` and `title` and may add any other member. A `status` inside `details` is ignored.
2. The Content-Type is always `application/problem+json; charset=utf-8`, also when another type was set before.
3. The settings 'json spaces', 'json replacer' and 'json escape' work as in `res.json()`.
4. `details` may be a string: it becomes the member `detail`. It may also be an `Error`: then `detail` is its message, but only when `err.expose === true`. Otherwise nothing about the error is sent.
5. `status` must be an integer from 400 to 599. If it is not an integer, throw a `TypeError`; if it is out of range, throw a `RangeError`. Nothing is sent or changed before the error is thrown.
6. It returns `res`.

Add tests in `test/res.problem.js`, and an entry at the top of History.md. Run tests with `npm test`; `npm run lint` must pass."""
def setup(root): project(root, REPO); git_init(root)
def solve(root):
    sub(root, "lib/response.js", "/**\n * Send JSON response with JSONP callback support.\n", """/**
 * Send an error answer as `application/problem+json`.
 *
 * @param {number} status
 * @param {string|object|Error} [details]
 * @return {ServerResponse} for chaining
 * @public
 */

res.problem = function problem (status, details) {
  if (!Number.isInteger(status)) {
    throw new TypeError('status must be an integer');
  }
  if (status < 400 || status > 599) {
    throw new RangeError('status must be from 400 to 599');
  }

  let members = details;
  if (typeof details === 'string') {
    members = { detail: details };
  } else if (details instanceof Error) {
    members = details.expose === true ? { detail: details.message } : {};
  }

  const title = statuses.message[status] || 'Error';
  this.status(status);
  this.set('Content-Type', 'application/problem+json');
  return this.json({ type: 'about:blank', title, status, ...members, status }); // eslint-disable-line no-dupe-keys
};

/**
 * Send JSON response with JSONP callback support.
""")
    write(root, "History.md", "unreleased\n=====\n\n* Add `res.problem()`\n\n" + read(root, "History.md"))
    write(root, "test/res.problem.js", "'use strict';\n\nconst express = require('../');\nconst request = require('supertest');\n\ndescribe('res.problem', function () {\n  it('should send a problem', function (done) {\n    const app = express();\n    app.use(function (req, res) { res.problem(404); });\n    request(app).get('/').expect(404, { type: 'about:blank', title: 'Not Found', status: 404 }, done);\n  });\n});\n")
R = "lib/response.js"
MUTANTS = [("200 is allowed", R, "if (status < 400 || status > 599)", "if (status < 200 || status > 599)"), ("600 is allowed", R, "if (status < 400 || status > 599)", "if (status < 400 || status > 600)"),
           ("text status is allowed", R, "if (!Number.isInteger(status))", "if (!Number.isInteger(Number(status)))"), ("status in details wins", R, "...members, status }); // eslint-disable-line no-dupe-keys", "...members });"),
           ("keeps an older type", R, "  this.set('Content-Type', 'application/problem+json');\n  return this.json", "  if (!this.get('Content-Type')) this.set('Content-Type', 'application/problem+json');\n  return this.json"),
           ("leaks hidden errors", R, "details.expose === true ? { detail: details.message } : {}", "{ detail: details.message }"), ("never shows errors", R, "details.expose === true ? { detail: details.message } : {}", "{}"),
           ("details cannot replace the title", R, "{ type: 'about:blank', title, status, ...members, status }", "{ type: 'about:blank', status, ...members, title, status }"),
           ("settings are ignored", R, "  return this.json({ type: 'about:blank', title, status, ...members, status });", "  return this.send(JSON.stringify({ type: 'about:blank', title, status, ...members, status }));"),
           ("string is ignored", R, "members = { detail: details };", "members = {};")]
H = """const assert=require('node:assert/strict'),http=require('node:http'),express=require('./');
const call=(h,o={},set)=>new Promise((ok,no)=>{const a=express();a.set('env','test');if(set)set(a);a.use(h);const s=a.listen(0,()=>{http.request({port:s.address().port,method:o.method||'GET'},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>{s.close();ok({code:r.statusCode,type:r.headers['content-type'],h:r.headers,b});});}).on('error',no).end();});});
const J=r=>JSON.parse(r.b);
"""
PROBES = [("details object is not changed", H + "(async()=>{const d={a:1,status:1};await call((q,r)=>r.problem(400,d));assert.deepEqual(d,{a:1,status:1});console.log('OK')})()"),
          ("a code without a standard text still has a title", H + "(async()=>{const r=await call((q,r)=>r.problem(499));const b=J(r);assert.equal(r.code,499);assert.ok(typeof b.title==='string'&&b.title.length>0);console.log('OK')})()"),
          ("null details work", H + "(async()=>{const r=await call((q,r)=>r.problem(400,null));assert.deepEqual(J(r),{type:'about:blank',title:'Bad Request',status:400});console.log('OK')})()"),
          ("fields on a hidden error are not sent", H + "(async()=>{const e=Object.assign(new Error('secret'),{code:'DB1',expose:false});const r=await call((q,r)=>r.problem(500,e));assert.deepEqual(J(r),{type:'about:blank',title:'Internal Server Error',status:500});console.log('OK')})()")]
CODE = H + r"""
(async()=>{let r=await call((q,s)=>s.problem(404)); assert.equal(r.code,404); assert.equal(r.type,'application/problem+json; charset=utf-8'); assert.deepEqual(J(r),{type:'about:blank',title:'Not Found',status:404});
r=await call((q,s)=>s.type('html').problem(409,{title:'T',type:'/x',detail:'d',status:200,more:[1]})); assert.equal(r.code,409); assert.equal(r.type,'application/problem+json; charset=utf-8'); assert.deepEqual(J(r),{type:'/x',title:'T',status:409,detail:'d',more:[1]});
r=await call((q,s)=>s.problem(422,'bad <b>'),{},a=>{a.set('json escape',true);a.set('json spaces',2);a.set('json replacer',(k,v)=>k==='type'?undefined:v);}); assert.match(r.b,/\\u003cb/); assert.match(r.b,/\n  "title"/); assert.deepEqual(J(r),{title:http.STATUS_CODES[422],status:422,detail:'bad <b>'});
r=await call((q,s)=>s.problem(500,new Error('secret'))); assert.ok(!r.b.includes('secret')); assert.ok(!('detail' in J(r)));
r=await call((q,s)=>s.problem(400,Object.assign(new Error('shown'),{expose:true}))); assert.equal(J(r).detail,'shown'); r=await call((q,s)=>s.problem(400,Object.assign(new Error('no'),{expose:1}))); assert.ok(!r.b.includes('"no"'));
for(const [v,T] of [['404',TypeError],[404.5,TypeError],[undefined,TypeError],[NaN,TypeError],[200,RangeError],[399,RangeError],[600,RangeError]]){r=await call((q,s)=>{let t;s.type('text');try{s.problem(v)}catch(e){t=e} s.set('x-t',String(t&&t.constructor===T)+s.statusCode+s.headersSent+s.get('content-type')); s.end();}); assert.equal(r.h['x-t'],'true200falsetext/plain; charset=utf-8',String(v));}
for(const c of [400,599]) assert.equal((await call((q,s)=>s.problem(c))).code,c);
r=await call((q,s)=>{const x=s.problem(400); if(x!==s) throw new Error('not res');}); assert.equal(r.code,400);
console.log('OK');})().catch(e=>{console.error(e);process.exit(1)});"""
def check(root, reply):
    return all_of(lambda: cjs(root, CODE), lambda: mocha(root, original_tests(root, REPO, "test")), lambda: mocha(root), lambda: (env_sh(root, {}, "npx", "eslint", ".")[0] == 0, "lint failed"),
                  lambda: ((Path(root) / "test/res.problem.js").exists() and "problem" in changed(root, "History.md"), "no test file or no History entry"))
