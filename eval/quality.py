"""How good are the tests that a run wrote? Decided by code, no model. python3 quality.py ROUND [--set dev] [--arms a,b]
The run's test files are put into our reference solution. Then each planted bug (MUTANTS) goes in, one at a time. A bug is caught when a test that
passes on the reference fails with it. Tests that fail on the reference itself are left out and counted (off). Writes results/ROUND.quality.jsonl.
python3 quality.py --selftest exam : the project's own tests, as the task gives them, must miss every planted bug, and each bug must break the hidden check."""
import concurrent.futures as cf, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
here = Path(__file__).resolve().parent; sys.path.insert(0, str(here)); sys.dont_write_bytecode = True
from common import WORK, added, py_results, read, write
from run import LOGS, load
def task_file(name): return next(here.glob(f"*/{name}.py"))
def results(m, d, files): return (getattr(m, "RESULTS", None) or py_results)(d, files) if files else {}
def patch_files(p): return [f for f in re.findall(r"^\+\+\+ b/(.+)$", p.read_text(errors="replace"), re.M)] if p.stat().st_size else []
def caught(m, patch):
    """patch None: the given tests."""
    with tempfile.TemporaryDirectory(dir=WORK, prefix="q-") as d:
        m.setup(d); isT = re.compile(m.TESTS)
        if patch is None: files = m.GIVEN
        else:
            files = [f for f in patch_files(patch) if isT.search(f)]
            if files: subprocess.run(["git", "apply", "--binary", *[f"--include={f}" for f in files], str(patch)], cwd=d, check=True, capture_output=True)
        keep = {f: read(d, f) for f in files}; m.solve(d)
        for f, t in keep.items(): write(d, f, t)
        runnable = [f for f in files if re.search(getattr(m, "RUNNABLE", r"(^|/)test_[^/]*\.py$"), f)]
        good = results(m, d, runnable); base = {t for t, ok in good.items() if ok}; hit = []
        for name, f, old, new in m.MUTANTS:
            t = read(d, f); assert t.count(old) == 1, (name, t.count(old)); write(d, f, t.replace(old, new)); r = results(m, d, runnable); write(d, f, t)
            if base and (not r or any(r.get(x) is False for x in base)): hit.append(name)
        return hit, len(good) - len(base), len(good)
def look(row):
    m = load(task_file(row["task"])); p = LOGS / row["round"] / f"{row['task']}.{row['arm']}.{row['rep']}.patch"; out = dict(task=row["task"], arm=row["arm"], rep=row["rep"])
    if getattr(m, "MUTANTS", None): hit, off, n = caught(m, p); out |= dict(caught=len(hit), of=len(m.MUTANTS), off=off, tests=n, missed=[x[0] for x in m.MUTANTS if x[0] not in hit])
    text = p.read_text(errors="replace"); cur = ""; c = {"test_lines": 0, "src_lines": 0}
    for l in text.splitlines():
        if l.startswith("+++ b/"): cur = l[6:]
        elif l.startswith("+") and not l.startswith("+++"): c["test_lines" if re.search(getattr(m, "TESTS", "test"), cur) else "src_lines"] += 1
    return out | c
def selftest(f):
    m = load(f)
    if not getattr(m, "MUTANTS", None): return True, f"     {f.stem}: no planted bugs"
    hit, off, n = caught(m, None); weak = []
    for name, file, old, new in m.MUTANTS:
        with tempfile.TemporaryDirectory(dir=WORK, prefix="q-") as d:
            m.setup(d); m.solve(d); t = read(d, file); assert t.count(old) == 1, (name, t.count(old)); write(d, file, t.replace(old, new))
            if m.check(d, "")[0]: weak.append(name)
    ok = not hit and not off and n > 0; return ok, f"{'good' if ok else 'BAD '} {f.stem}: {len(m.MUTANTS)} bugs, caught by the given tests: {hit}, {n} tests, {off} fail on the reference; not seen by the hidden check: {weak}"
if __name__ == "__main__":
    a = sys.argv[1:]
    with cf.ThreadPoolExecutor(4) as ex:
        if a[0] == "--selftest":
            res = list(ex.map(selftest, [f for f in sorted((here / a[1]).glob("*.py")) if len(a) < 3 or f.stem.startswith(a[2])])); [print(r[1]) for r in res]; sys.exit(not all(r[0] for r in res))
        out = here / "results" / f"{a[0]}.quality.jsonl"; have = {(r["task"], r["arm"], r["rep"]) for r in map(json.loads, open(out))} if out.exists() else set()
        rows = [r for r in map(json.loads, open(here / "results" / f"{a[0]}.jsonl")) if (r["task"], r["arm"], r["rep"]) not in have]
        with open(out, "a") as o:
            for r in ex.map(look, rows): o.write(json.dumps(r) + "\n"); o.flush()
    tot = {}
    for r in map(json.loads, open(out)):
        t = tot.setdefault(r["arm"], [0, 0, 0, 0, 0]); t[0] += r.get("caught", 0); t[1] += r.get("of", 0); t[2] += r["test_lines"]; t[3] += r["src_lines"]; t[4] += 1
    for k, t in sorted(tot.items()): print(f"{k:<14} caught {t[0]}/{t[1]}  test lines {t[2]/t[4]:.0f}  source lines {t[3]/t[4]:.0f} per run")
