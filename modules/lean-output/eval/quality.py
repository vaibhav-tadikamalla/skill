"""Quality of a finished run of a final/ task, decided by code. python3 quality.py runs/<round>/<task>.<arm>.<rep>.jsonl ... (no model is used)
ok: the hidden check, again. caught: the run's own test folder is put into our reference solution; then each planted fault (MUTANTS) goes in, one at a time.
A fault is caught when a test that passes on the reference fails with it. Tests that fail on the reference itself are left out and counted (off).
probes: behaviour the task does not name. tests, src: added lines. reply: characters of the final answer.
python3 quality.py --selftest: without the run's tests, no planted fault may be caught."""
import concurrent.futures, json, re, shutil, sys, tempfile, xml.etree.ElementTree as ET
from pathlib import Path
sys.dont_write_bytecode = True; here = Path(__file__).resolve().parent; sys.path.insert(0, str(here))
import real_common as c
from run import load
# Every test run gets its own network. Without that, hundreds of express test runs used up all free ports (EADDRINUSE) and passing tests looked failed.
_env_sh = c.env_sh
c.env_sh = lambda root, env, *cmd, timeout=200: _env_sh(root, env, "unshare", "-n", sys.executable, "-I", str(here / "lo.py"), *cmd, timeout=timeout)
FINAL = {f.stem: f for f in (here / "final").glob("*.py")}

def results(kind, d):
    """{test name: passed}"""
    if kind == "py":
        c.env_sh(d, c.PY, sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "--junitxml=.j.xml", "tests")
        try: tree = ET.parse(Path(d) / ".j.xml")
        except (OSError, ET.ParseError): return {}
        (Path(d) / ".j.xml").unlink()
        return {f"{t.get('classname')}::{t.get('name')}": not (t.findall("failure") + t.findall("error")) for t in tree.iter("testcase")}
    _, out = c.env_sh(d, {}, "npx", "mocha", "--exit", "--require", "./test/support/env", "--reporter", "json", "--reporter-option", "output=.j.json", "test/", "test/acceptance/")
    try: j = json.loads((Path(d) / ".j.json").read_text())
    except (OSError, ValueError): return {}
    return {t["fullTitle"]: not t["err"] for t in j["tests"]}

def caught(m, tests):
    """tests: a folder with the run's tests, or None for the project's own tests as the task gives them."""
    folder = "tests" if m.KIND == "py" else "test"
    with tempfile.TemporaryDirectory(dir=Path.home(), prefix="q-") as d:
        m.setup(d)
        keep = Path(d) / "_given"; shutil.copytree(Path(d) / folder, keep, symlinks=True); m.solve(d)
        shutil.rmtree(Path(d) / folder); shutil.copytree(tests or keep, Path(d) / folder, symlinks=True); shutil.rmtree(keep)
        good = results(m.KIND, d); base = {t for t, ok in good.items() if ok}; hit = []
        assert len(base) > 1000, f"only {len(base)} tests pass on the reference: the scoring is broken"
        for name, f, old, new in m.MUTANTS:
            t = c.read(d, f); assert t.count(old) == 1, (name, t.count(old)); c.write(d, f, t.replace(old, new))
            r = results(m.KIND, d); c.write(d, f, t)
            if not r or any(r.get(t) is False for t in base): hit.append(name)
        return hit, len(good) - len(base), len(good)

def probe(m, d):
    run = c.click_code if m.KIND == "py" else c.cjs
    return {name: run(d, code)[0] for name, code in m.PROBES}

def look(f):
    f = Path(f).resolve(); m = load(FINAL[f.name.split(".")[0]]); folder = "tests" if m.KIND == "py" else "test"
    with tempfile.TemporaryDirectory(dir=Path.home(), prefix="q-") as d:
        reply = next((e.get("result", "") for e in map(json.loads, f.read_text().splitlines()) if e.get("type") == "result"), "")
        m.setup(d); p = f.with_suffix(".patch")
        if p.stat().st_size: c.subprocess.run(["git", "apply", "--binary", str(p)], cwd=d, check=True, capture_output=True)
        r = dict(run=f.stem, ok=m.check(d, reply)[0], reply=len(reply))
        for h in (".hidden_tests", "hidden_tests"): shutil.rmtree(Path(d) / h, ignore_errors=True)
        r["tests"] = len(c.changed(d, folder).splitlines()); r["src"] = len(c.changed(d, "src", "lib").splitlines())
        if m.MUTANTS: hit, r["off"], _ = caught(m, Path(d) / folder); r["caught"] = len(hit); r["of"] = len(m.MUTANTS); r["missed"] = [x[0] for x in m.MUTANTS if x[0] not in hit]
        if m.PROBES: p = probe(m, d); r["probes"] = sum(p.values()); r["probes_of"] = len(p); r["probes_failed"] = [k for k, v in p.items() if not v]
        return r

def selftest(f):
    m = load(f); hit, off, n = caught(m, None) if m.MUTANTS else ([], 0, 0)
    with tempfile.TemporaryDirectory(dir=Path.home(), prefix="q-") as d:
        m.setup(d); before = probe(m, d); m.solve(d); after = probe(m, d)
    return f"{'ok ' if not hit and not off and all(after.values()) else 'BAD'} {f.stem}: {len(m.MUTANTS)} faults, seen by the given tests: {hit}, tests {n}, failing on the reference {off}, probes on the reference {after}"

if __name__ == "__main__":
    args = sys.argv[1:]; fn = look
    if args == ["--selftest"]: args, fn = sorted(FINAL.values()), selftest
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        for r in ex.map(fn, args): print(r if isinstance(r, str) else json.dumps(r), flush=True)
