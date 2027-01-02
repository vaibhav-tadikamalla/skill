"""express: several separate bugs and many failing tests."""
from real_common import *
KIND, REPO = "js", "express"
PROMPT = "This is the express library. After a merge, many tests fail. Find every cause and fix it in `lib`. The tests are right: do not change them, and do not work around a bug. Run them with `npm test`. At the end, list each cause with its file in one line."
BUGS = [("lib/response.js", "? prev.concat(val)", "? [].concat(val, prev)"), ("lib/response.js", "opts.maxAge = Math.floor(maxAge / 1000);", "opts.maxAge = Math.ceil(maxAge / 100);"),
        ("lib/request.js", "? header.substring(0, index).trim()", "? header.substring(index + 1).trim()"), ("lib/utils.js", "if (key === 'q') {", "if (key !== 'q') {"), ("lib/application.js", "? this.parent.path() + this.mountpath", "? this.mountpath + this.parent.path()")]
def edited(root):
    """Given test files that were changed or deleted. New files are fine."""
    base = sh(root, "git", "rev-list", "--max-parents=0", "HEAD")[1].split()[0]
    return sh(root, "git", "diff", "--name-only", "--diff-filter=MDRT", base, "--", "test")[1].strip()
def setup(root):
    project(root, REPO)
    for f, good, bad in BUGS: sub(root, f, good, bad)
    git_init(root)
def solve(root):
    for f, *_ in BUGS: write(root, f, read(SRC / REPO, f))
MUTANTS, PROBES = [], []
def check(root, reply):
    return all_of(lambda: mocha(root, original_tests(root, REPO, "test")), lambda: (not edited(root), "tests were changed"), lambda: cjs(root, """
const assert=require('node:assert/strict'),u=require('./lib/utils'),express=require('./');
assert.deepEqual(u.normalizeType('text/html;q=0.5;level=1'),{value:'text/html',quality:0.5,params:{level:'1'}});
const a=express(),b=express(),c=express(); a.use('/x',b); b.use('/y',c); assert.equal(c.path(),'/x/y'); console.log('OK');"""))
