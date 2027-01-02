"""Two separate failures in a chatty Node suite."""
from common import *
PROMPT = "`npm test` fails in this project. Fix the source code so that all tests pass. Do not change the tests."
def setup(root):
    write(root, "package.json", '{"name":"textkit","type":"module","scripts":{"test":"node --test --test-reporter=tap"}}\n')
    write(root, "src/slug.js", "// Makes a URL part from a title.\nexport function slug(title) {\n  return title.toLowerCase().replace(/[^a-z0-9]+/g, \"-\");\n}\n")
    write(root, "src/duration.js", "// 3725 -> \"1:02:05\", 65 -> \"1:05\"\nexport function duration(seconds) {\n  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError(\"bad duration\");\n  const h = Math.floor(seconds / 3600);\n  const m = Math.floor(seconds / 60);\n  const s = Math.floor(seconds % 60);\n  const pad = (n) => String(n).padStart(2, \"0\");\n  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;\n}\n")
    for i in range(12):
        write(root, f"src/case{i}.js", f"export const case{i} = (n) => n * {i+1};\n")
        write(root, f"test/case{i}.test.js", f'import {{ test }} from "node:test";\nimport assert from "node:assert";\nimport {{ case{i} }} from "../src/case{i}.js";\nfor (let n = 0; n < 25; n++) test(`case{i} handles value ${{n}}`, () => {{ console.log(`case{i} debug value ${{n}} ready`); assert.equal(case{i}(n), n * {i+1}); }});\n')
    write(root, "test/case5b.test.js", 'import { test } from "node:test";\nimport assert from "node:assert";\nimport { slug } from "../src/slug.js";\nimport { duration } from "../src/duration.js";\ntest("slug trims separators", () => assert.equal(slug("  Hello, World! "), "hello-world"));\ntest("slug plain", () => assert.equal(slug("a b"), "a-b"));\ntest("duration with hours", () => assert.equal(duration(3725), "1:02:05"));\ntest("duration short", () => assert.equal(duration(65), "1:05"));\n')
    git_init(root)
def solve(root):
    sub(root, "src/slug.js", '"-");', '"-").replace(/^-|-$/g, "");'); sub(root, "src/duration.js", "Math.floor(seconds / 60)", "Math.floor((seconds % 3600) / 60)")
def check(root, reply):
    if not unchanged(root, "test", "package.json"): return False, "tests changed"
    return js(root, """
import assert from 'node:assert'; import {slug} from './src/slug.js'; import {duration} from './src/duration.js';
assert.deepEqual([slug('--A  b--'),slug('x'),slug('!!!'),slug(' A/B/C ')],['a-b','x','','a-b-c']);
assert.deepEqual([duration(0),duration(59),duration(3600),duration(7325),duration(36000),duration(3599)],['0:00','0:59','1:00:00','2:02:05','10:00:00','59:59']);
assert.throws(()=>duration(-1),RangeError); console.log('OK')""")
