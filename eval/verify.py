"""Checks the checks, without a model: python3 verify.py dev|exam|chat [task]. Untouched and every WRONG solution must fail, every right one (solve, solve2) must pass."""
import concurrent.futures as cf, shutil, sys, tempfile
from pathlib import Path
here = Path(__file__).resolve().parent; sys.path.insert(0, str(here)); sys.dont_write_bytecode = True
from common import WORK
from run import load
def trial(f, label, fn, want):
    m = load(f); d = tempfile.mkdtemp(prefix="v-", dir=WORK)
    try:
        m.setup(d); reply = (getattr(m, fn)(d) if fn else "") or ""; ok, why = m.check(d, reply)
        return ok == want, f"{'good' if ok == want else 'BAD '} {f.stem:<24}{label:<12}{'pass' if ok else 'fail'}  {'' if ok else why.strip()[-200:]!r}"
    except Exception as e: return False, f"BAD  {f.stem:<24}{label:<12}{e!r}"[:600]
    finally: shutil.rmtree(d, ignore_errors=True)
if __name__ == "__main__":
    jobs = []
    for f in sorted((here / sys.argv[1]).glob("*.py")):
        if len(sys.argv) > 2 and not f.stem.startswith(sys.argv[2]): continue
        m = load(f); jobs += [(f, "untouched", None, False)] + [(f, n, n, True) for n in ("solve", "solve2") if hasattr(m, n)] + [(f, n, n, False) for n in dir(m) if n.startswith("wrong")]
    with cf.ThreadPoolExecutor(4) as ex: 
        res = []
        for f in cf.as_completed([ex.submit(trial, *j) for j in jobs]): res.append(f.result()); print(res[-1][1], flush=True)
    sys.exit(not all(r[0] for r in res))
