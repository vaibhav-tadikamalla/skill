"""Tries a reviewer on finished, saved changes: python3 reviewtry.py ROUND ARM [--model sonnet] [--rules ../plugin/rules/review.md] [--only h1,h8] [--tag name] [--effort medium]
Each change is judged without running the work again. Answers go to /root/evalwork/logs/<ROUND>/review-<tag>/, costs to results/review-<tag>.jsonl."""
import argparse, concurrent.futures as cf, json, subprocess, sys, tempfile
from pathlib import Path
from run import LOGS, here, load, KEEP, ENV
import os
p = argparse.ArgumentParser(); p.add_argument("round"); p.add_argument("arm"); p.add_argument("--set", default="hard"); p.add_argument("--model", default="sonnet"); p.add_argument("--effort", default="medium"); p.add_argument("--rules", default=str(here.parent / "plugin/rules/review.md")); p.add_argument("--only"); p.add_argument("--tag", default="a"); p.add_argument("--dry", action="store_true"); p.add_argument("--rep", default="1")
a = p.parse_args(); out = LOGS / a.round / f"review-{a.tag}"; out.mkdir(parents=True, exist_ok=True)
JS = "import { evidence, snapshot, forget } from '%s/plugin/src/evidence.ts'; import { execFileSync } from 'node:child_process'; const [dir, patch, prompt, reply] = process.argv.slice(1); const s = snapshot(dir); execFileSync('git', ['apply', '--binary', patch], { cwd: dir }); const r = evidence(s.root, { ...s, requests: [prompt], reply }); process.stdout.write(r.text); forget(s.box)" % here.parent
def one(t):
    m = load(t); patch = LOGS / a.round / f"{t.stem}.{a.arm}.{a.rep}.patch"
    if not patch.exists(): return
    with tempfile.TemporaryDirectory() as d:
        m.setup(Path(d)); last = [json.loads(l) for l in patch.with_suffix(".jsonl").read_text().splitlines()][-1]
        e = subprocess.run(["node", "--disable-warning=ExperimentalWarning", "--input-type=module", "-e", JS, d, str(patch), m.PROMPT, str(last.get("result", ""))], capture_output=True, text=True)
        if e.returncode: return print(t.stem, e.stderr[-500:])
        (out / f"{t.stem}.in").write_text(e.stdout)
        if a.dry: return print(t.stem, len(e.stdout))
        env = ENV | {k: v for k, v in os.environ.items() if KEEP.match(k)} | {"HOME": d, "CLAUDE_CONFIG_DIR": d + "/.cfg", "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1"}
        r = subprocess.run(["claude", "-p", "--model", a.model, "--effort", a.effort, "--tools", "", "--system-prompt", Path(a.rules).read_text(), "--output-format", "json", "--strict-mcp-config", "--setting-sources", "user"], input=e.stdout, capture_output=True, text=True, env=env, cwd="/tmp")
        j = json.loads(r.stdout); j = j[-1] if isinstance(j, list) else j
    (out / f"{t.stem}.txt").write_text(j["result"])
    u = j["usage"]; row = dict(task=t.stem, model=a.model, tag=a.tag, cost=j["total_cost_usd"], inp=u["input_tokens"] + u["cache_creation_input_tokens"] + u["cache_read_input_tokens"], out=u["output_tokens"], secs=j["duration_ms"] / 1000)
    open(here / "results" / f"review-{a.tag}.jsonl", "a").write(json.dumps(row) + "\n"); print(f"\n== {row}\n{j['result']}", flush=True)
ts = [t for t in sorted((here / a.set).glob("*.py")) if not a.only or t.stem.split("_")[0] in a.only.split(",")]
with cf.ThreadPoolExecutor(3) as ex: list(ex.map(one, ts))
