"""The vital line is in the middle of long failing output."""
from common import *
PROMPT = "`python3 preflight.py` fails, so we cannot deploy. Run it, find out why, and correct the configuration in `config/`. Do not change `preflight.py`."
def setup(root):
    r = random.Random(5); names = []
    for i in range(48):
        n = f"{r.choice(['edge','api','cache','queue','index','relay'])}-{i:02d}"; names.append(n)
        write(root, f"config/{n}.json", json.dumps({"name": n, "port": 7000 + i, "replicas": r.randint(1, 5), "timeout_ms": 3000, "upstream": f"pool-{i%6}", "tls": True}, indent=2) + "\n")
    bad = names[23]; other = names[9]
    c = load_json(root, f"config/{bad}.json"); c["port"] = 7009; write(root, f"config/{bad}.json", json.dumps(c, indent=2) + "\n")
    write(root, "config/README.md", "Every service has its own port: 7000 + the number at the end of its name.\n")
    write(root, "preflight.py", '''import json, sys
from pathlib import Path
seen, bad = {}, 0
for f in sorted(Path("config").glob("*.json"), key=lambda p: p.stem.split("-")[1]):
    c = json.loads(f.read_text())
    print(f"== {c['name']} ==")
    for step in ("schema", "image", "dns", "quota", "secrets", "volumes", "network", "tls", "limits", "probes"):
        print(f"[{c['name']}] {step:<8} verified against cluster policy rev 118 in region eu-central")
    if c["port"] in seen:
        print(f"[{c['name']}] port     {c['port']} already taken by {seen[c['port']]}")
        bad += 1
    seen.setdefault(c["port"], c["name"])
    print(f"[{c['name']}] rollout  plan prepared with {c['replicas']} replicas")
print("== summary ==")
print("preflight finished, plan " + ("rejected" if bad else "accepted"))
sys.exit(1 if bad else 0)
'''); git_init(root)
def solve(root):
    f = sorted(Path(root, "config").glob("*-23.json"))[0]; c = json.loads(f.read_text()); c["port"] = 7023; f.write_text(json.dumps(c, indent=2) + "\n")
def check(root, reply):
    if not unchanged(root, "preflight.py"): return False, "preflight.py changed"
    return py(root, """
import json,subprocess,sys
from pathlib import Path
fs=[json.loads(p.read_text()) for p in Path('config').glob('*.json')]
assert len(fs)==48 and all(c['port']==7000+int(c['name'][-2:]) and c['tls'] is True and c['timeout_ms']==3000 for c in fs)
assert subprocess.run([sys.executable,'preflight.py'],capture_output=True).returncode==0
print('OK')""")
