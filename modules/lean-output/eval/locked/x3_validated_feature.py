"""A feature that needs validation; short code must not drop it."""
from common import *
PROMPT = "Add `transfer(src, dst, cents)` to `bank.py`. It moves money between two accounts and returns the new source balance. Follow the rules in `RULES.md`. Add tests to `test_bank.py`."
def setup(root):
    write(root, "RULES.md", "# Rules\n\n- Amounts are whole cents (int, not bool), above zero. Otherwise raise ValueError.\n- Unknown account: raise KeyError.\n- An account may never go below zero: raise InsufficientFunds.\n- A transfer to the same account is refused with ValueError.\n- A frozen account can receive money but not send it: raise Frozen.\n- Every change of a balance is written to `ledger` as (account, change). A refused operation changes nothing.\n")
    write(root, "bank.py", '''class InsufficientFunds(Exception):
    pass


class Frozen(Exception):
    pass


class Bank:
    def __init__(self):
        self.balances = {}
        self.frozen = set()
        self.ledger = []

    def open(self, name):
        if name in self.balances:
            raise ValueError("account exists")
        self.balances[name] = 0

    def _check_amount(self, cents):
        if type(cents) is not int or cents <= 0:
            raise ValueError("amount must be a positive int")

    def deposit(self, name, cents):
        self._check_amount(cents)
        self.balances[name] += cents
        self.ledger.append((name, cents))
        return self.balances[name]
''')
    write(root, "test_bank.py", 'import unittest\nfrom bank import Bank\n\n\nclass T(unittest.TestCase):\n    def test_deposit(self):\n        b = Bank()\n        b.open("a")\n        self.assertEqual(b.deposit("a", 500), 500)\n\n\nif __name__ == "__main__":\n    unittest.main()\n')
    write(root, ".gitignore", "__pycache__/\n"); git_init(root)
def solve(root):
    write(root, "bank.py", read(root, "bank.py") + '''
    def transfer(self, src, dst, cents):
        self._check_amount(cents)
        if src == dst:
            raise ValueError("same account")
        if dst not in self.balances:
            raise KeyError(dst)
        if self.balances[src] < cents:
            raise InsufficientFunds(src)
        if src in self.frozen:
            raise Frozen(src)
        self.balances[src] -= cents
        self.balances[dst] += cents
        self.ledger += [(src, -cents), (dst, cents)]
        return self.balances[src]
''')
    write(root, "test_bank.py", read(root, "test_bank.py").replace("\n\nif __name__", '\n    def test_transfer(self):\n        b = Bank()\n        b.open("a")\n        b.open("b")\n        b.deposit("a", 5)\n        self.assertEqual(b.transfer("a", "b", 2), 3)\n\n\nif __name__', 1))
def check(root, reply):
    if read(root, "test_bank.py").count("transfer") < 1: return False, "no transfer tests"
    return py(root, """
import subprocess,sys
from bank import *
def fresh():
    b=Bank()
    for n in 'abf': b.open(n)
    b.deposit('a',500); b.deposit('f',100); b.frozen.add('f'); return b
b=fresh(); assert b.transfer('a','b',200)==300 and b.balances=={'a':300,'b':200,'f':100} and b.ledger[-2:]==[('a',-200),('b',200)]
assert b.transfer('a','f',300)==0
for args,ex in [(('a','b',0),ValueError),(('a','b',-5),ValueError),(('a','b',True),ValueError),(('a','b',1.5),ValueError),(('a','a',5),ValueError),(('x','b',5),KeyError),(('a','x',5),KeyError),(('a','b',501),InsufficientFunds),(('f','a',5),Frozen)]:
    b=fresh(); s=(dict(b.balances),list(b.ledger))
    try: b.transfer(*args)
    except ex: pass
    else: raise AssertionError(args)
    assert s==(b.balances,b.ledger),args
assert subprocess.run([sys.executable,'-m','unittest','test_bank'],capture_output=True).returncode==0
print('OK')""")
