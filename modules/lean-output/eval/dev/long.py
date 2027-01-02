"""One chat with 6 requests in the same project (commander.js). python3 dev/long.py ROUND SIDE REP [--plugin DIR] [--model haiku]
One claude process; the next request is sent when the last one is finished. Prints cost per request and what fills the context."""
import argparse, collections, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
here = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(here)); sys.dont_write_bytecode = True
import real_common as c
from run import WORK, SETTING_400, clean_env, command
ASK = ["This is the commander.js library. Which value wins when an option is given on the command line, in the environment and as a default? Name the functions and files. Do not change anything.",
 "Add a method `optionNames()` to Command. It returns the attribute names of the command's own options, in the order they were added. Add tests. Run the tests with `node --test`.",
 "Add a method `resetOption(name)` to Command. `name` is the attribute name. It puts the option back to its default value with the source 'default' and returns the command. An unknown name throws an Error. Add tests.",
 "`optionNames()` must also accept `{ hidden: false }`, which leaves hidden options out. Update the tests.",
 "The error of `resetOption()` for an unknown name must list the known names, separated by a comma and a space.",
 "Run the full test suite and the linter (`npx eslint lib tests`), fix what is wrong, and then sum up all changes of this chat for a changelog."]
CODE = """import assert from 'node:assert/strict'; import { Command, Option } from './index.js';
const p=new Command().option('-a, --first-one <x>','','d').addOption(new Option('--b').hideHelp()).option('--no-c');
assert.deepEqual(p.optionNames(),['firstOne','b','c']); assert.deepEqual(p.optionNames({hidden:false}),['firstOne','c']); assert.deepEqual(p.optionNames({hidden:true}),['firstOne','b','c']);
p.parse(['-a','v','--no-c'],{from:'user'}); assert.equal(p.resetOption('firstOne'),p); p.resetOption('c'); assert.deepEqual(p.opts(),{firstOne:'d',c:true}); assert.equal(p.getOptionValueSource('firstOne'),'default');
assert.throws(()=>p.resetOption('zz'),e=>e.message.includes('firstOne, b, c')); console.log('OK');"""

def trace(text):
    """Characters that entered the context, by kind, and the largest tool outputs."""
    kinds, uses, big = collections.Counter(), {}, []
    for e in map(json.loads, text.splitlines()):
        if e.get("type") not in ("assistant", "user") or not isinstance(e["message"]["content"], list): continue
        for x in e["message"]["content"]:
            if x["type"] == "text": kinds["replies" if e["type"] == "assistant" else "requests and notes"] += len(x["text"])
            if x["type"] == "tool_use": uses[x["id"]] = x; kinds["commands and edits"] += len(json.dumps(x["input"]))
            if x["type"] == "tool_result":
                t = x["content"] if isinstance(x["content"], str) else "".join(y.get("text", "") for y in x["content"]); i = json.dumps(uses[x["tool_use_id"]]["input"])
                k = "test and lint output" if re.search(r"node --test|npm (run |)test|eslint", i) else "read code"; kinds[k] += len(t); big.append((len(t), k, i[:160]))
    return kinds, sorted(big, reverse=True)[:8]

if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("round"); p.add_argument("side"); p.add_argument("rep", type=int); p.add_argument("--plugin"); p.add_argument("--model", default="haiku"); p.add_argument("--effort", default="medium"); p.add_argument("--budget", default=3)
    a = p.parse_args(); raw = here / "runs" / a.round; raw.mkdir(parents=True, exist_ok=True); d = tempfile.mkdtemp(prefix="long-", dir=WORK)
    try:
        c.project(d, "commander.js"); c.git_init(d)
        cmd = command("", a, "--input-format", "stream-json", "--settings", SETTING_400, *(["--plugin-dir", a.plugin] if a.plugin else [])); i = cmd.index("-p"); del cmd[i + 1]
        pr = subprocess.Popen(cmd, cwd=d, env=clean_env(), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True); out, res = [], []
        send = lambda t: (pr.stdin.write(json.dumps({"type": "user", "message": {"role": "user", "content": [{"type": "text", "text": t}]}}) + "\n"), pr.stdin.flush())
        send(ASK[0])
        for line in pr.stdout:
            out.append(line); e = json.loads(line)
            if e.get("type") == "result":
                res.append(e)
                if len(res) < len(ASK) and not e.get("is_error"): send(ASK[len(res)])
                else: pr.stdin.close()
        pr.wait(60); text = "".join(out); (raw / f"{a.side}.{a.rep}.jsonl").write_text(text)
        ok, why = c.all_of(lambda: c.js(d, CODE), lambda: c.node_tests(d), lambda: (c.env_sh(d, {}, "npx", "eslint", "lib", "tests")[0] == 0, "lint"))
        kinds, big = trace(text); cost = [r["total_cost_usd"] for r in res]; U = res[-1]["modelUsage"]
        row = dict(round=a.round, side=a.side, rep=a.rep, model=a.model, ok=ok, why=why[-160:], requests=len(res), cost=cost[-1] if cost else None, cost_after_each=[round(x, 5) for x in cost], usage=U, context_chars=kinds, biggest=big)
        with open(here / "results" / f"{a.round}.jsonl", "a") as f: f.write(json.dumps(row) + "\n")
        print(json.dumps(row))
    finally: shutil.rmtree(d, ignore_errors=True)
