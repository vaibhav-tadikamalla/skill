"""Scores a finished run again with the current check: replays its edits and commands in a fresh project. No model is used.
python3 replay.py runs/w1/r4_commander_reports.plain.1.jsonl"""
import json, subprocess, sys, tempfile
from pathlib import Path
from run import PRIVATE_TMP, clean_env, here, load

def rebuild(f, d):
    """Makes the project in d as it was at the end of run f. Returns (task module, final reply)."""
    m = load(next(x for x in here.glob(f"*/{f.name.split('.')[0]}.py")))
    events = [json.loads(l) for l in f.read_text().splitlines()]; old = next(e["cwd"] for e in events if e.get("subtype") == "init")
    uses, failed, reply = {}, set(), ""
    for e in events:
        if e.get("type") == "assistant":
            for c in e["message"]["content"]:
                if c.get("type") == "tool_use": uses[c["id"]] = c
        if e.get("type") == "user" and isinstance(e["message"]["content"], list):
            failed |= {c["tool_use_id"] for c in e["message"]["content"] if c.get("type") == "tool_result" and c.get("is_error")}
        if e.get("type") == "result": reply = e.get("result", "")
    m.setup(d); steps = Path(d) / ".git"; cwd = [d]
    edit = "import json,sys;x=json.load(open(sys.argv[1]));p=x['file_path'];w=x.get('content');t=w if w is not None else open(p).read().replace(x['old_string'],x['new_string'],-1 if x.get('replace_all') else 1);open(p,'w').write(t)"
    script = ["export STEPS=" + str(steps)]
    for n, (i, c) in enumerate(uses.items()):
        x = json.loads(json.dumps(c["input"]).replace(old, d))
        if c["name"] == "Bash":
            if "stress" in x["command"] or "-m \"\"" in x["command"]: continue  # only the very long extra test runs
            (steps / f"s{n}.sh").write_text(x["command"] + "\npwd > $STEPS/cwd\n"); script.append(f'cd "$(cat $STEPS/cwd 2>/dev/null || echo {d})"; timeout 100 bash $STEPS/s{n}.sh')
        elif c["name"] in ("Edit", "Write") and i not in failed:
            (steps / f"s{n}.json").write_text(json.dumps(x)); script.append(f'python3 -c "{edit}" $STEPS/s{n}.json')
    subprocess.run([*PRIVATE_TMP, "bash", "-c", "\n".join(script)], cwd=d, env=clean_env(), capture_output=True, timeout=600)
    return m, reply

if __name__ == "__main__":
    f = Path(sys.argv[1])
    with tempfile.TemporaryDirectory(dir=Path.home()) as d:
        m, reply = rebuild(f, d); ok, why = m.check(d, reply); print(json.dumps(dict(run=f.stem, ok=ok, why=why[-200:])))
