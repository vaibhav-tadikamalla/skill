"""Second score for e5, see FINAL.md: all original tests pass and no given test was changed. python3 dev/e5_second.py exam2"""
import sys, tempfile
from pathlib import Path
here = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(here), str(here / "final")]; sys.dont_write_bytecode = True
import e5_express_regressions as m, real_common as c
for p in sorted((here / "runs" / sys.argv[1]).glob("e5_*.patch")):
    with tempfile.TemporaryDirectory(dir=Path.home(), prefix="q-") as d:
        m.setup(d); c.subprocess.run(["git", "apply", "--binary", str(p)], cwd=d, check=True) if p.stat().st_size else None
        ok, why = c.all_of(lambda: c.mocha(d, c.original_tests(d, m.REPO, "test")), lambda: (not m.edited(d), "tests were changed"))
        print(p.stem, "shown by tests, all fixed:", ok, "" if ok else why[:120], "| found the fifth bug:", "'q'" in c.changed(d, "lib/utils.js"))
