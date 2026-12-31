"""Proves every check: it must fail on the untouched project and pass on the reference solution. No model is used."""
import importlib.util, sys, tempfile
from pathlib import Path
here = Path(__file__).parent; sys.path.insert(0, str(here)); sys.dont_write_bytecode = True
bad = 0
for f in sorted([*here.glob("tasks/*.py"), *here.glob("locked/*.py")]):
    spec = importlib.util.spec_from_file_location(f.stem, f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    with tempfile.TemporaryDirectory() as d:
        m.setup(d); before = m.check(d, "word " * 200)
    with tempfile.TemporaryDirectory() as d:
        m.setup(d); m.solve(d); after = m.check(d, "word " * 200)
    good = not before[0] and after[0]; bad += not good
    print("ok  " if good else "BAD ", f.stem, "| untouched:", before[1][-90:].strip().replace("\n", " "), "| solved:", after[1][-300:])
sys.exit(bad)
