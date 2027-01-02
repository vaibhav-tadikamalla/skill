"""Change one shared function and all of its callers."""
from common import *
PROMPT = "In this project `format_price(amount)` takes the amount in euros as a float. Change it to take whole cents as an int: `format_price(cents)`. It must raise `TypeError` for anything that is not an int (a bool is not an int here). Update all callers so that the text the program prints stays the same, and update the tests."
def setup(root):
    write(root, "app/__init__.py", "")
    write(root, "app/money.py", 'def format_price(amount):\n    """Text for a price, for example 12.5 -> \'12.50 EUR\'."""\n    sign = "-" if amount < 0 else ""\n    return f"{sign}{abs(amount):,.2f} EUR"\n')
    write(root, "app/cart.py", 'from app.money import format_price\n\n\ndef cart_line(name, qty, unit_cents):\n    return f"{qty} x {name}: {format_price(qty * unit_cents / 100)}"\n')
    write(root, "app/invoice.py", 'from app import money\n\n\ndef invoice_total(lines):\n    """lines: list of (qty, price in euros as text, like \'19.99\')."""\n    total = sum(qty * float(price) for qty, price in lines)\n    return "Total: " + money.format_price(total)\n')
    write(root, "app/refund.py", 'from app.money import format_price as fmt\n\n\ndef refund_note(order, euros):\n    return f"Refund for {order}: {fmt(-euros)}"\n')
    write(root, "app/report.py", 'from app.money import format_price\n\nFORMATTERS = {"text": str, "price": format_price}\n\n\ndef report(rows):\n    """rows: list of (label, kind, value). Prices are floats in euros."""\n    return "\\n".join(f"{label}: {FORMATTERS[kind](value)}" for label, kind, value in rows)\n')
    write(root, "app/shipping.py", 'from app.money import format_price\n\nRATES = {"DE": 4.99, "FR": 7.49, "US": 19.0}\n\n\ndef shipping_label(country):\n    return f"Shipping to {country}: {format_price(RATES[country])}"\n')
    write(root, "main.py", 'from app.cart import cart_line\nfrom app.invoice import invoice_total\nfrom app.refund import refund_note\nfrom app.report import report\nfrom app.shipping import shipping_label\n\nprint(cart_line("pen", 3, 129))\nprint(invoice_total([(3, "19.99"), (1, "0.29"), (7, "1.10")]))\nprint(refund_note("A17", 8.29))\nprint(report([("Orders", "text", 12), ("Revenue", "price", 1234567.89)]))\nfor c in ("DE", "FR", "US"):\n    print(shipping_label(c))\n')
    write(root, "test_money.py", 'import unittest\nfrom app.money import format_price\n\n\nclass T(unittest.TestCase):\n    def test_format(self):\n        self.assertEqual(format_price(12.5), "12.50 EUR")\n        self.assertEqual(format_price(-3.0), "-3.00 EUR")\n        self.assertEqual(format_price(1234.5), "1,234.50 EUR")\n\n\nif __name__ == "__main__":\n    unittest.main()\n')
    write(root, ".gitignore", "__pycache__/\n"); git_init(root)
def solve(root):
    write(root, "app/money.py", 'def format_price(cents):\n    if type(cents) is not int:\n        raise TypeError("cents must be an int")\n    sign = "-" if cents < 0 else ""\n    return f"{sign}{abs(cents) // 100:,}.{abs(cents) % 100:02d} EUR"\n')
    sub(root, "app/cart.py", " / 100", ""); sub(root, "app/invoice.py", "money.format_price(total)", "money.format_price(round(total * 100))")
    sub(root, "app/refund.py", "fmt(-euros)", "fmt(-round(euros * 100))"); sub(root, "app/report.py", '"price": format_price}', '"price": lambda e: format_price(round(e * 100))}')
    sub(root, "app/shipping.py", "format_price(RATES[country])", "format_price(round(RATES[country] * 100))")
    t = read(root, "test_money.py").replace("12.5)", "1250)").replace("-3.0)", "-300)").replace("1234.5)", "123450)"); write(root, "test_money.py", t)
def check(root, reply):
    return py(root, """
import subprocess,sys
from app.money import format_price as f
assert [f(1250),f(-300),f(0),f(5),f(123456789),f(-29)]==['12.50 EUR','-3.00 EUR','0.00 EUR','0.05 EUR','1,234,567.89 EUR','-0.29 EUR']
for bad in (1.0,True,'5',None):
    try: f(bad)
    except TypeError: continue
    raise AssertionError(repr(bad))
r=subprocess.run([sys.executable,'main.py'],capture_output=True,text=True)
assert r.stdout=='3 x pen: 3.87 EUR\\nTotal: 67.96 EUR\\nRefund for A17: -8.29 EUR\\nOrders: 12\\nRevenue: 1,234,567.89 EUR\\nShipping to DE: 4.99 EUR\\nShipping to FR: 7.49 EUR\\nShipping to US: 19.00 EUR\\n', r.stdout+r.stderr
assert subprocess.run([sys.executable,'-m','unittest','test_money'],capture_output=True).returncode==0
print('OK')""")
