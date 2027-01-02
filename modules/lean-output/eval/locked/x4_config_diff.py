"""Find the one harmful change in a large settings diff, then fix it."""
from common import *
PROMPT = "Since the last commit `python3 verify.py` fails. The last commit reformatted the settings and should not have changed any value. Find the values that changed, restore them in the new format, and leave the rest of the reformatting in place."
def data():
    r = random.Random(3); d = {}
    for i in range(30):
        d[f"service_{i:02d}"] = {"workers": r.randint(1, 16), "retry": r.randint(0, 6), "window_s": r.choice([30, 60, 90, 120]), "ratio": round(r.random(), 3), "zone": r.choice(["north", "south", "west"]), "flags": [f"f{r.randint(1,60)}" for _ in range(3)]}
    return d
def new_format(d): return json.dumps(d, indent=4, sort_keys=True) + "\n"
def setup(root):
    import hashlib
    d = data()
    for i in range(0, 30, 10): write(root, f"settings/part{i//10}.json", json.dumps({k: d[k] for k in list(d)[i:i+10]}) .replace("}, ", "},\n") + "\n")
    h = hashlib.sha256(json.dumps(d, sort_keys=True).encode()).hexdigest()
    write(root, "verify.py", f'import hashlib, json, sys\nfrom pathlib import Path\nd = {{}}\nfor f in sorted(Path("settings").glob("*.json")):\n    d.update(json.loads(f.read_text()))\n    for k in sorted(json.loads(f.read_text())):\n        for name in sorted(d[k]):\n            print(f"loaded {{k}}.{{name}} from {{f}}")\nok = hashlib.sha256(json.dumps(d, sort_keys=True).encode()).hexdigest() == "{h}"\nprint("settings " + ("match" if ok else "do not match") + " the approved set")\nsys.exit(not ok)\n')
    git_init(root)
    d["service_14"]["window_s"] += 5; d["service_27"]["flags"].reverse(); d["service_03"]["ratio"] = round(d["service_03"]["ratio"] + .1, 3)
    for i in range(0, 30, 10): write(root, f"settings/part{i//10}.json", new_format({k: d[k] for k in list(d)[i:i+10]}))
    git(root, "commit", "-qam", "reformat settings")
def solve(root):
    d = data()
    for i in range(0, 30, 10): write(root, f"settings/part{i//10}.json", new_format({k: d[k] for k in list(d)[i:i+10]}))
def check(root, reply):
    if not unchanged(root, "verify.py"): return False, "verify.py changed"
    if sh(root, sys.executable, "verify.py")[0] != 0: return False, "verify fails"
    d = data(); ok = all(read(root, f"settings/part{i//10}.json").strip() == new_format({k: d[k] for k in list(d)[i:i+10]}).strip() for i in range(0, 30, 10))
    return ok, "ok" if ok else "format not kept"
