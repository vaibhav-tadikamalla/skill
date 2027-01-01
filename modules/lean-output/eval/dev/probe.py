"""Live look at the guard hook: one Haiku chat that reads a big file twice. python3 dev/probe.py"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent)); sys.dont_write_bytecode = True
from run import WORK, clean_env, command
ASK = "Do exactly this, one call at a time: 1. Read the file big.txt with the Read tool, without limit. 2. Run the Bash command: cat big.txt. 3. Say what each call gave you, in one line each."
with tempfile.TemporaryDirectory(dir=WORK) as d:
    (Path(d) / "big.txt").write_text("".join(f"{i} line\n" for i in range(900)))
    out = subprocess.run(command(ASK, argparse.Namespace(model="haiku", effort="medium", budget=0.3), "--plugin-dir", str(WORK / "v/guard")), cwd=d, env=clean_env(), stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=100).stdout
for e in map(json.loads, out.splitlines()):
    if e["type"] in ("assistant", "user") and isinstance(e["message"]["content"], list):
        for x in e["message"]["content"]: print(e["type"], json.dumps(x)[:160], "...", json.dumps(x)[-420:] if len(json.dumps(x)) > 160 else "")
    if e["type"] == "result": print(e["total_cost_usd"])
