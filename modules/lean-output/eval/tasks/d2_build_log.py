"""Root cause in a 5,000 line build log with cascading errors."""
from common import *
PROMPT = ('The nightly build failed. Its log is in `build.log`. Many errors in it are only consequences of one first failure. '
          'Find the root cause and write `answer.json` with the keys "module" (the module that failed first), "file" (the source file named in that first error), "line" (number) and "symbol" (the missing symbol).')
def setup(root):
    r = random.Random(7); mods = [f"{a}-{b}" for a in ("core","net","ui","data","auth","sync","media") for b in ("api","impl","model","util","test")]
    L = ["[12:00:01] nightly build #4812 on agent-07", "[12:00:01] toolchain 17.0.9"]
    n = 0
    def tick():
        nonlocal n; n += 1; return f"[12:{n//600:02d}:{n//10%60:02d}]"
    for i, m in enumerate(mods):
        L.append(f"{tick()} :{m}:configure")
        for k in range(r.randint(110, 150)):
            c = r.choice(["compiling","checking","writing class for","linking","up-to-date"])
            L.append(f"{tick()} :{m}: {c} src/{m.replace('-','/')}/Unit{r.randint(1,400)}.kt ({r.randint(2,90)} ms)")
            if r.random() < .02: L.append(f"{tick()} :{m}: warning: parameter 'ctx' is never used at Unit{r.randint(1,400)}.kt:{r.randint(5,300)}")
            if m == "data-model" and k == 71:
                L.append(f"{tick()} :{m}: src/data/model/LedgerEntry.kt:148:27 unresolved reference: RoundingPolicy")
                L.append(f"{tick()} :{m}: compilation finished with problems, artifact data-model.jar not produced")
        if i > mods.index("data-model") and r.random() < .75:
            for _ in range(r.randint(2, 6)):
                L.append(f"{tick()} :{m}: ERROR src/{m.replace('-','/')}/Unit{r.randint(1,400)}.kt:{r.randint(5,300)}:9 cannot access class 'LedgerEntry', artifact data-model.jar missing")
        L.append(f"{tick()} :{m}: done")
    L += [f"{tick()} ERROR: 41 modules skipped, 17 failed", "BUILD FAILED"]
    write(root, "build.log", "\n".join(L) + "\n"); git_init(root)
def solve(root):
    write(root, "answer.json", '{"module":"data-model","file":"src/data/model/LedgerEntry.kt","line":148,"symbol":"RoundingPolicy"}')
def check(root, reply):
    a = load_json(root, "answer.json")
    if not isinstance(a, dict): return False, "no answer.json"
    ok = (str(a.get("module","")).strip(":") == "data-model" and str(a.get("file","")).endswith("LedgerEntry.kt")
          and str(a.get("line")) == "148" and "RoundingPolicy" in str(a.get("symbol")))
    return ok, "ok" if ok else str(a)[:200]
