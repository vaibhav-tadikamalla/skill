"""express: an app setting that changes two existing functions."""
from real_common import *
KIND, REPO = "js", "express"
PROMPT = """This is the express library. Add the app setting 'cookie options': default options for every cookie the app sends.

    app.set('cookie options', { httpOnly: true, sameSite: 'lax' })

Rules:
1. `res.cookie(name, value, options)` uses the defaults. An option given in the call replaces the default with the same name.
2. `res.clearCookie(name, options)` uses them too, so that domain, path and the rest match the cookie that was set. As before, the cookie always expires in the past and never gets a max-age. A default `signed` has no effect on `clearCookie`.
3. The setting may also be a function `(req, name) => options`, called for each cookie.
4. `app.set('cookie options', x)` throws a `TypeError` right away when `x` is not a plain options object, a function, `null` or `undefined` (for example a string, a number or an array). `null` and `undefined` remove the defaults.
5. Without the setting nothing changes.

Add tests in `test/app.cookie-options.js`, describe the setting in the comments of `res.cookie`, and add an entry at the top of History.md. Run tests with `npm test`; `npm run lint` must pass."""
def setup(root): project(root, REPO); git_init(root)
def solve(root):
    R = "lib/response.js"
    sub(root, R, "  const opts = { path: '/', ...options, expires: new Date(1) };\n  // ensure maxAge is not passed\n  delete opts.maxAge;\n\n  return this.cookie(name, '', opts);\n", "  const defaults = { ...cookieDefaults(this, name) };\n  delete defaults.signed;\n  const opts = { path: '/', ...defaults, ...options, expires: new Date(1) };\n  // ensure maxAge is not passed\n  delete opts.maxAge;\n\n  return writeCookie(this, name, '', opts);\n")
    sub(root, R, "res.cookie = function cookie (name, value, options) {\n  const opts = { ...options };\n  const secret = this.req.secret;\n", "res.cookie = function cookie (name, value, options) {\n  // defaults come from the app setting 'cookie options'\n  return writeCookie(this, name, value, { ...cookieDefaults(this, name), ...options });\n};\n\nfunction cookieDefaults (res, name) {\n  const setting = res.app.get('cookie options');\n  return typeof setting === 'function' ? setting(res.req, name) : setting;\n}\n\nfunction writeCookie (res, name, value, opts) {\n  const secret = res.req.secret;\n")
    sub(root, R, "  this.append('Set-Cookie', serialize(name, String(val), opts));\n\n  return this;\n};", "  res.append('Set-Cookie', serialize(name, String(val), opts));\n\n  return res;\n}")
    sub(root, "lib/application.js", "  // set value\n  this.settings[setting] = val;\n", "  if (setting === 'cookie options' && val != null && typeof val !== 'function' &&\n    (typeof val !== 'object' || Array.isArray(val))) {\n    throw new TypeError('cookie options must be an object or a function');\n  }\n\n  // set value\n  this.settings[setting] = val;\n")
    write(root, "History.md", "unreleased\n=====\n\n* Add the setting 'cookie options'\n\n" + read(root, "History.md"))
    write(root, "test/app.cookie-options.js", "'use strict';\n\nconst express = require('../');\nconst request = require('supertest');\n\ndescribe('cookie options', function () {\n  it('should use defaults', function (done) {\n    const app = express();\n    app.set('cookie options', { httpOnly: true });\n    app.use(function (req, res) { res.cookie('a', 'b').end(); });\n    request(app).get('/').expect('Set-Cookie', 'a=b; Path=/; HttpOnly', done);\n  });\n});\n")
R, A = "lib/response.js", "lib/application.js"
MUTANTS = [("defaults win over the call", R, "{ ...cookieDefaults(this, name), ...options });", "{ ...options, ...cookieDefaults(this, name) });"), ("clearCookie has no defaults", R, "{ path: '/', ...defaults, ...options, expires", "{ path: '/', ...options, expires"),
           ("clearCookie: defaults win over the call", R, "{ path: '/', ...defaults, ...options, expires", "{ path: '/', ...options, ...defaults, expires"),
           ("clearCookie signs", R, "  delete defaults.signed;\n", ""), ("clearCookie takes a default expires", R, "...options, expires: new Date(1) };", "...options, expires: defaults.expires || new Date(1) };"),
           ("function without name", R, "setting(res.req, name)", "setting(res.req)"), ("function without req", R, "setting(res.req, name)", "setting(undefined, name)"),
           ("no TypeError", A, "    throw new TypeError('cookie options must be an object or a function');", "    val = undefined;"), ("arrays are accepted", A, "(typeof val !== 'object' || Array.isArray(val))", "(typeof val !== 'object')"), ("null is refused", A, "val != null && typeof val !== 'function'", "val !== undefined && typeof val !== 'function' && (val === null || true)")]
H = """const assert=require('node:assert/strict'),http=require('node:http'),express=require('./');
const call=(a)=>new Promise((ok,no)=>{const s=a.listen(0,()=>{http.request({port:s.address().port},r=>{r.resume();r.on('end',()=>{s.close();ok(r.headers['set-cookie']);});}).on('error',no).end();});});
const app=(v,h)=>{const a=express();a.set('env','test');if(v!==undefined)a.set('cookie options',v);a.use(h);return a;};
"""
PROBES = [("defaults stay as they are after a cookie", H + "(async()=>{const d={maxAge:60000};const a=app(d,(q,r)=>{r.cookie('a','1');r.cookie('b','2');r.clearCookie('c');r.end();});const c=await call(a);assert.ok(c[0].includes('Max-Age=60;')&&c[1].includes('Max-Age=60;'));assert.deepEqual(d,{maxAge:60000});console.log('OK')})()"),
          ("the function may return nothing", H + "(async()=>{const c=await call(app(()=>undefined,(q,r)=>{r.cookie('a','1');r.clearCookie('b');r.end();}));assert.equal(c[0],'a=1; Path=/');assert.match(c[1],/^b=; Path=\\/; Expires=Thu, 01 Jan 1970/);console.log('OK')})()"),
          ("the function is called once per cookie", H + "(async()=>{const n=[];await call(app((q,name)=>{n.push(name);return {};},(q,r)=>{r.cookie('a','1');r.clearCookie('b');r.end();}));assert.deepEqual(n,['a','b']);console.log('OK')})()"),
          ("a mounted app takes the setting of its parent", H + "(async()=>{const s=express();s.use((q,r)=>r.cookie('a','1').end());const p=express();p.set('cookie options',{httpOnly:true});p.use(s);assert.equal((await call(p))[0],'a=1; Path=/; HttpOnly');console.log('OK')})()")]
CODE = H + r"""
(async()=>{const D={httpOnly:true,sameSite:'lax',domain:'x.com',path:'/p'};
let c=await call(app(D,(q,r)=>{r.cookie('a','1');r.cookie('b','2',{httpOnly:false,path:'/q'});r.clearCookie('c');r.clearCookie('d',{path:'/z',maxAge:5});r.end();}));
assert.deepEqual(c,['a=1; Domain=x.com; Path=/p; HttpOnly; SameSite=Lax','b=2; Domain=x.com; Path=/q; SameSite=Lax','c=; Domain=x.com; Path=/p; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax','d=; Domain=x.com; Path=/z; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax']);
c=await call(app({maxAge:60000,expires:new Date(9e12)},(q,r)=>{r.cookie('a','1');r.clearCookie('b');r.end();})); assert.match(c[0],/Max-Age=60;/); assert.match(c[1],/Expires=Thu, 01 Jan 1970/); assert.doesNotMatch(c[1],/Max-Age/);
c=await call(app((q,n)=>({path:q.url,domain:n+'.com'}),(q,r)=>{r.cookie('a','1');r.cookie('b','1',{path:'/k'});r.clearCookie('c');r.end();})); assert.equal(c[0],'a=1; Domain=a.com; Path=/'); assert.equal(c[1],'b=1; Domain=b.com; Path=/k'); assert.match(c[2],/^c=; Domain=c.com/);
c=await call(app({signed:true},(q,r)=>{q.secret='s';r.cookie('a','1');r.clearCookie('b');r.cookie('c','1',{signed:false});r.end();})); assert.match(c[0],/^a=s%3A1\./); assert.match(c[1],/^b=; /); assert.equal(c[2],'c=1; Path=/');
c=await call(app(undefined,(q,r)=>{r.cookie('a','1');r.clearCookie('b');r.end();})); assert.deepEqual(c,['a=1; Path=/','b=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT']);
for(const x of ['a',1,true,[],['a']]) assert.throws(()=>express().set('cookie options',x),TypeError,String(x));
for(const x of [null,undefined]){const a=express();a.set('cookie options',{httpOnly:true});a.set('cookie options',x);a.use((q,r)=>{r.cookie('a','1');r.end();});assert.deepEqual(await call(a),['a=1; Path=/']);}
console.log('OK');})().catch(e=>{console.error(e);process.exit(1)});"""
def check(root, reply):
    return all_of(lambda: cjs(root, CODE), lambda: mocha(root, original_tests(root, REPO, "test")), lambda: mocha(root), lambda: (env_sh(root, {}, "npx", "eslint", ".")[0] == 0, "lint failed"),
                  lambda: ((Path(root) / "test/app.cookie-options.js").exists() and "cookie options" in changed(root, "History.md") and "cookie options" in changed(root, "lib/response.js"), "no test file, comment or History entry"))
