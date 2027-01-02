"""Idea 1: the 5-minute cache price, and what a pause longer than 5 minutes costs. Two Haiku requests in one chat, 330 seconds apart. python3 dev/pause.py"""
import argparse, json, subprocess, sys, tempfile, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent)); sys.dont_write_bytecode = True
from run import WORK, clean_env, command
a = argparse.Namespace(model="haiku", effort="medium", budget=0.2)
with tempfile.TemporaryDirectory(dir=WORK) as d:
    sid = None
    for n in (1, 2):
        if n == 2: time.sleep(330)
        out = subprocess.run(command("Reply with ok.", a, *(["--resume", sid] if sid else [])), cwd=d, env=clean_env() | {"CLAUDE_CODE_PROMPT_CACHE_TTL": "5m"}, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=100).stdout
        r = next(e for e in map(json.loads, out.splitlines()) if e.get("type") == "result"); sid = r["session_id"]; u = r["usage"]
        if r.get("is_error"): sys.exit(f"request {n} failed, no result: {str(r)[:400]}")
        print(n, "write", u["cache_creation_input_tokens"], u.get("cache_creation"), "read", u["cache_read_input_tokens"], "out", u["output_tokens"], "cost", r["total_cost_usd"], flush=True)
