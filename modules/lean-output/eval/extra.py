"""An extra look at quality, not part of the pass rule. Written after reading six of our own runs, before the other w2 runs of r4 and r5 were done.
python3 extra.py runs/w2/r4_commander_reports.plain.1.jsonl ...
ok: the hidden check, again. lint: eslint and prettier on lib, tests and typings (commander.js only). tests, src: added lines.
probe: r1 chain completion does not offer a command again after its alias was used. r4 the environment also wins over config for a list option.
r5 same order as the help when help groups are used, and describe() leaves old-style argument descriptions alone. reply: characters."""
import concurrent.futures, json, sys, tempfile
from pathlib import Path
from replay import rebuild
import real_common as c
PROBES = {"r1": ("py", """
import click
from click.shell_completion import ShellComplete
g=click.Group("g",chain=True,commands=[click.Command("commit",aliases=["ci"]),click.Command("push")])
v=[i.value for i in ShellComplete(g,{},"g","_G").get_completions(["ci"],"c")]; assert "commit" not in v,v
print("OK")"""), "r4": ("js", """
import assert from 'node:assert/strict'; import { Command, Option } from './index.js'; process.env.Q='new';
const p=new Command().addOption(new Option('--tag <n...>').env('Q')); p.setOptionValueWithSource('tag',['old'],'config'); p.parse([],{from:'user'}); assert.deepEqual(p.opts().tag,['new']); console.log('OK');"""),
 "r5": ("js", """
import assert from 'node:assert/strict'; import { Command, Option } from './index.js';
const p=new Command('x').addOption(new Option('--a').helpGroup('One')).addOption(new Option('--b').helpGroup('Two')).addOption(new Option('--c').helpGroup('One'));
const order=p.helpInformation().match(/--(a|b|c|help)\\b/g); assert.deepEqual(p.describe().options.map(o=>o.long),order);
const q=new Command('y').argument('<f>').description('D',{f:'legacy'}); const before=q.registeredArguments[0].description; q.describe(); assert.equal(q.registeredArguments[0].description,before); console.log('OK');""")}
def look(f):
    f = Path(f)
    with tempfile.TemporaryDirectory(dir=Path.home()) as d:
        m, reply = rebuild(f, d); t = f.name[:2]; r = dict(run=f.stem, ok=m.check(d, reply)[0], reply=len(reply))
        c.shutil.rmtree(Path(d) / ".hidden_tests", ignore_errors=True)
        r["tests"] = len(c.changed(d, "tests").splitlines()); r["src"] = len(c.changed(d, "src", "lib").splitlines())
        if t in ("r3", "r4", "r5"): r["lint"] = c.env_sh(d, {}, "npx", "eslint", "lib", "tests", "typings")[0] == 0 and c.env_sh(d, {}, "npx", "prettier", "--check", "lib", "tests", "typings")[0] == 0
        if t in PROBES: kind, code = PROBES[t]; r["probe"], why = (c.click_code if kind == "py" else c.js)(d, code)
        return r
with concurrent.futures.ThreadPoolExecutor(4) as ex:
    for r in ex.map(look, sys.argv[1:]): print(json.dumps(r), flush=True)
