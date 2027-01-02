"""python3 salvage.py ROUND task.arm.rep MODEL : judges a finished run again from its saved log and patch, when the runner itself failed after the run."""
import json, subprocess, sys, tempfile
from pathlib import Path
from run import LOGS, RUNS, here, load, parse, seen_cost
rnd, tag, model = sys.argv[1:4]; task, arm, rep = tag.split("."); text = (LOGS / rnd / f"{tag}.jsonl").read_text(); r = next(d for d in map(parse, reversed(text.splitlines())) if d.get("type") == "result"); u = lambda k: r["usage"].get(k) or 0
with tempfile.TemporaryDirectory(dir=RUNS) as d:
    m = load(here / "exam" / f"{task}.py"); m.setup(Path(d)); subprocess.run(["git", "apply", "--binary", str(LOGS / rnd / f"{tag}.patch")], cwd=d, check=True); ok, why = m.check(Path(d), str(r.get("result", "")))
row = dict(round=rnd, task=task, arm=arm, rep=int(rep), model=model, ok=ok, why="" if ok else why.strip()[-300:], cost=r["total_cost_usd"], turns=r["num_turns"], inp=u("input_tokens"), cache_write=u("cache_creation_input_tokens"), cache_read=u("cache_read_input_tokens"), out=u("output_tokens"), secs=round(r["duration_ms"] / 1000, 1), api_secs=round(r["duration_ms"] / 1000, 1), reply=len(str(r.get("result", ""))), used=True, judged_from_log=True)
open(here / "results" / f"{rnd}.jsonl", "a").write(json.dumps(row) + "\n"); print(row)
