"""Start-up tokens of plugin versions in ~/lean-eval/v, one request each, no task. python3 dev/start.py haiku old batch"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent)); sys.dont_write_bytecode = True
from run import SETTING_400, WORK, clean_env, command
for v in ["plain", *sys.argv[2:]]:
    with tempfile.TemporaryDirectory(dir=WORK) as d:
        x = [] if v == "plain" else ["--plugin-dir", str(WORK / "v" / v)]
        out = subprocess.run(command("Reply with ok.", argparse.Namespace(model=sys.argv[1], effort="medium", budget=0.2), *x), cwd=d, env=clean_env(), stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=100).stdout
    u = next(e for e in map(json.loads, out.splitlines()) if e.get("type") == "assistant")["message"]["usage"]
    n = u["input_tokens"] + u["cache_creation_input_tokens"] + u["cache_read_input_tokens"]; base = n if v == "plain" else base; print(v, n, n - base)
