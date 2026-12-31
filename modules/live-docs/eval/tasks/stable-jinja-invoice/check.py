import re
from invoice import render_invoice

html = render_invoice("Tom & <b>Co</b>", [("Pen <x>", 3, 1.5), ("Ink", 1, 10)])
assert "<b>" not in html and "&lt;b&gt;" in html and "Tom &amp; " in html, html
cells = [c.strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", html, re.S)]
assert cells == ["Pen &lt;x&gt;", "3", "4.50", "Ink", "1", "10.00"], cells
assert re.search(r"<p[^>]*>\s*Total: 14\.50\s*</p>", html), html
assert len(re.findall(r"<tr", html)) == 2, html
