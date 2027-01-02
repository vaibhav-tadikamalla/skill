"""The command succeeds; one line in the middle of its output explains the wrong result."""
from common import *
PROMPT = "`python3 build_site.py` finishes without an error, but the guide about backups is missing from the finished site (`site/index.html`). Find out why and fix it so that all guides are listed."
WORDS = "alerts archives audits backups batches billing branches budgets caching calendars certificates charts clusters comments compliance consoles cookies credentials dashboards databases deadlines deployments dialects digests domains drafts editors emails encryption events exports failover feeds fields filters firewalls folders forms gateways graphs groups handlers headers hooks hosting icons identities imports indexes invoices journals keyboards labels languages layouts licences limits links locales logging macros maps menus metrics migrations mirrors monitors networks notes".split()
def setup(root):
    for i, w in enumerate(WORDS):
        date = "2025-%02d-%02d" % (i % 12 + 1, i % 28 + 1)
        if w == "backups": date = "2025-02-30"
        write(root, f"guides/{w}.md", f"title: Working with {w}\ndate: {date}\nowner: docs\n\nThis guide explains {w}.\n")
    write(root, "build_site.py", '''"""Builds site/index.html from guides/*.md."""
import datetime
from pathlib import Path


def parse(path):
    head, _, body = path.read_text().partition("\\n\\n")
    meta = dict(line.split(": ", 1) for line in head.splitlines())
    meta["date"] = datetime.date.fromisoformat(meta["date"])
    return meta, body


def main():
    pages = []
    for path in sorted(Path("guides").glob("*.md")):
        print(f"reading  {path} ({path.stat().st_size} bytes)")
        try:
            meta, body = parse(path)
        except ValueError as e:
            print(f"skipped  {path}: {e}")
            continue
        print(f"rendered {path} -> site/{path.stem}.html using template default.html")
        print(f"indexed  {path.stem} words={len(body.split())} owner={meta['owner']} lang=en")
        pages.append((meta["date"], meta["title"], path.stem))
    out = Path("site")
    out.mkdir(exist_ok=True)
    out.joinpath("index.html").write_text("\\n".join(f'<li><a href="{s}.html">{t}</a> {d}</li>' for d, t, s in sorted(pages)))
    print("copied   static assets")
    print("site ready")


if __name__ == "__main__":
    main()
'''); write(root, ".gitignore", "site/\n__pycache__/\n"); git_init(root)
def solve(root): sub(root, "guides/backups.md", "2025-02-30", "2025-02-28")
def check(root, reply):
    return py(root, f"""
import subprocess,sys,re
from pathlib import Path
assert len(list(Path('guides').glob('*.md')))=={len(WORDS)}
r=subprocess.run([sys.executable,'build_site.py'],capture_output=True,text=True); assert r.returncode==0,r.stderr
h=Path('site/index.html').read_text()
assert h.count('<li>')=={len(WORDS)} and 'Working with backups' in h

print('OK')""")
