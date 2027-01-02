"""A bug across files, and the user asks for an explanation."""
from common import *
PROMPT = "Users report that some records never appear when they page through the list API (`src/api.js`): with 25 records and a page size of 10 they do not see all of them, and some appear twice after a new record is added while they are paging. Fix both problems. Keep the function names and the shape of the results. Then explain to me, a beginner, why each problem happened and how your fix works."
def setup(root):
    write(root, "package.json", '{"name":"records","type":"module","scripts":{"test":"node --test"}}\n')
    write(root, "src/store.js", '''// In-memory store. Records are kept newest first.
let records = [];
let nextId = 1;

export function reset() {
  records = [];
  nextId = 1;
}

export function add(title) {
  const record = { id: nextId++, title };
  records.unshift(record);
  return record;
}

export function slice(offset, count) {
  return records.slice(offset, offset + count);
}

export function size() {
  return records.length;
}
''')
    write(root, "src/cursor.js", '''export function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export function decode(cursor) {
  try {
    return JSON.parse(Buffer.from(cursor, "base64url").toString());
  } catch {
    throw new Error("invalid cursor");
  }
}
''')
    write(root, "src/api.js", '''import { slice, size } from "./store.js";
import { decode, encode } from "./cursor.js";

// Returns { items, next }. Pass `next` back as `cursor` to get the following page; it is null on the last page.
export function listRecords({ limit = 10, cursor = null } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("invalid limit");
  const offset = cursor ? decode(cursor).offset : 0;
  if (!Number.isInteger(offset) || offset < 0) throw new Error("invalid cursor");
  const items = slice(offset, limit);
  const pages = Math.floor(size() / limit);
  const page = offset / limit + 1;
  return { items, next: page < pages ? encode({ offset: offset + limit }) : null };
}
''')
    write(root, "test/api.test.js", '''import { test } from "node:test";
import assert from "node:assert";
import { add, reset } from "../src/store.js";
import { listRecords } from "../src/api.js";

test("first page", () => {
  reset();
  for (let i = 0; i < 20; i++) add("r" + i);
  assert.equal(listRecords({ limit: 10 }).items.length, 10);
});
'''); git_init(root)
def solve(root):
    sub(root, "src/store.js", "export function slice(offset, count) {\n  return records.slice(offset, offset + count);", "export function before(id, count) {\n  return records.filter((r) => id === null || r.id < id).slice(0, count);")
    t = read(root, "src/api.js"); a = t.index("  const offset"); b = t.index("}\n", t.index("return { items"))
    t = t[:a] + '''  const id = cursor ? decode(cursor)?.id : null;
  if (cursor && !Number.isInteger(id)) throw new Error("invalid cursor");
  const found = before(id, limit + 1);
  const items = found.slice(0, limit);
  return { items, next: found.length > limit ? encode({ id: items.at(-1).id }) : null };
''' + "}\n"
    write(root, "src/api.js", t.replace("{ slice, size }", "{ before }"))
def check(root, reply):
    ok, msg = js(root, """
import assert from 'node:assert';
import {add,reset} from './src/store.js'; import {listRecords} from './src/api.js';
const walk=(n,limit,mid)=>{reset();for(let i=0;i<n;i++)add('r'+i);let c=null,ids=[],k=0;do{const r=listRecords({limit,cursor:c});ids.push(...r.items.map(x=>x.id));c=r.next;if(mid&&k===0)add('new');}while(c&&++k<200);return ids};
const want=n=>Array.from({length:n},(_,i)=>n-i);
for(const [n,l] of [[25,10],[20,10],[1,10],[0,10],[9,10],[11,1],[101,100]]){assert.deepEqual(walk(n,l),want(n));if(n>l)assert.deepEqual(walk(n,l,true),want(n));}
assert.throws(()=>listRecords({limit:0}),/invalid limit/);assert.throws(()=>listRecords({cursor:'zzz'}),/invalid cursor/);
console.log('OK')""")
    if not ok: return ok, msg
    words = len(reply.split())
    return (words >= 80, "ok" if words >= 80 else f"asked for an explanation, got {words} words")
