"""Start-up tokens of a session (first request, prompt 'Reply with ok.'), in an empty folder. python3 startup.py haiku"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path
from run import MODULE, WORK, arm_args, clean_env, command
a = argparse.Namespace(model=sys.argv[1], effort="medium", budget=0.2)
for arm in ("plain", "set400", "setting", "lean", "lean+400", "lean+set"):
    with tempfile.TemporaryDirectory(dir=WORK) as d:
        out = subprocess.run(command("Reply with ok.", a, *arm_args(arm, Path(d), MODULE)[0]), cwd=d, env=clean_env(), stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=100).stdout
    u = next(e for e in map(json.loads, out.splitlines()) if e.get("type") == "assistant")["message"]["usage"]
    print(f"{arm:<10}{u['input_tokens'] + u['cache_creation_input_tokens'] + u['cache_read_input_tokens']}")
