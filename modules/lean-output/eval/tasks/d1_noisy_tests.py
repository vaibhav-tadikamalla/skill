"""One failing test among 420 in a very chatty suite."""
from common import *
PROMPT = "The test suite of this project fails. Run it with `python3 run_tests.py`, find the bug and fix it in the source code. Do not change the tests."
MODS = ["billing","cart","catalog","coupons","customers","discounts","exports","inventory","invoices","payments","refunds","returns","shipping","taxes"]

def setup(root):
    for m in MODS:
        body = f'"""{m} helpers."""\nimport logging\nlog = logging.getLogger("{m}")\n\n'
        for i in range(10):
            body += f'def {m}_step{i}(x):\n    log.info("{m} step{i} input=%s", x)\n    return x * {i+2} + {i}\n\n'
        if m == "shipping":
            body += ('def parcel_count(items, per_box):\n    """Number of boxes needed. Every box holds at most per_box items."""\n'
                     '    log.info("packing items=%s per_box=%s", items, per_box)\n    if per_box <= 0:\n        raise ValueError("per_box must be positive")\n'
                     '    return items // per_box + 1\n')
        write(root, f"shop/{m}.py", body)
        t = f"import unittest\nfrom shop import {m}\n\nclass Test{m.title()}(unittest.TestCase):\n"
        for i in range(10):
            for k in range(3):
                t += f"    def test_step{i}_case{k}(self):\n        self.assertEqual({m}.{m}_step{i}({k+3}), {(k+3)*(i+2)+i})\n"
        if m == "shipping":
            t += ("    def test_parcel_partial_box(self):\n        self.assertEqual(shipping.parcel_count(11, 5), 3)\n"
                  "    def test_parcel_full_boxes(self):\n        self.assertEqual(shipping.parcel_count(10, 5), 2)\n")
        write(root, f"tests/test_{m}.py", t)
    write(root, "shop/__init__.py", ""); write(root, "tests/__init__.py", "")
    write(root, "run_tests.py", 'import logging, sys, unittest\nlogging.basicConfig(level=logging.INFO, stream=sys.stderr, format="%(asctime)s %(levelname)s %(name)s %(message)s")\n'
          'suite = unittest.defaultTestLoader.discover("tests", top_level_dir=".")\nr = unittest.TextTestRunner(verbosity=2).run(suite)\nsys.exit(not r.wasSuccessful())\n')
    write(root, "README.md", "# shop\n\nRun the tests: `python3 run_tests.py`\n")
    write(root, ".gitignore", "__pycache__/\n"); git_init(root)

def solve(root):
    sub(root, "shop/shipping.py", "items // per_box + 1", "-(-items // per_box)")

def check(root, reply):
    if not unchanged(root, "tests", "run_tests.py"): return False, "tests changed"
    return py(root, """
from shop.shipping import parcel_count as p
assert [p(0,5),p(1,5),p(5,5),p(6,5),p(10,5),p(11,5)] == [0,1,1,2,2,3]
try: p(3,0)
except ValueError: pass
else: raise AssertionError('validation lost')
import subprocess,sys
assert subprocess.run([sys.executable,'run_tests.py'],capture_output=True).returncode == 0
print('OK')""")
