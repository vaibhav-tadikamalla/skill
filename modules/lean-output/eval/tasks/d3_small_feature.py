"""Add a small option to a CLI."""
from common import *
PROMPT = "Add an `export` command to this todo CLI: `python3 todo.py export --format csv` prints all items as CSV with the header `id,title,done,due`, and `--format json` prints them as a JSON list. CSV is the default. `done` is `true` or `false` in both formats' natural form, and a missing due date is empty in CSV and null in JSON."
APP = '''"""Tiny todo list. Items live in todo.json next to this file."""
import argparse
import json
import sys
from pathlib import Path

DB = Path(__file__).with_name("todo.json")


def load():
    return json.loads(DB.read_text()) if DB.exists() else []


def save(items):
    DB.write_text(json.dumps(items, indent=2))


def cmd_add(args):
    items = load()
    item = {"id": max((i["id"] for i in items), default=0) + 1, "title": args.title, "done": False, "due": args.due}
    items.append(item)
    save(items)
    print(f"added {item['id']}")


def cmd_list(args):
    for i in load():
        if args.all or not i["done"]:
            print(f"{i['id']:>3} [{'x' if i['done'] else ' '}] {i['title']}" + (f" (due {i['due']})" if i.get("due") else ""))


def cmd_done(args):
    items = load()
    for i in items:
        if i["id"] == args.id:
            i["done"] = True
            save(items)
            print(f"done {args.id}")
            return
    sys.exit(f"no item {args.id}")


def main(argv=None):
    p = argparse.ArgumentParser(prog="todo")
    s = p.add_subparsers(dest="cmd", required=True)
    a = s.add_parser("add")
    a.add_argument("title")
    a.add_argument("--due")
    a.set_defaults(fn=cmd_add)
    l = s.add_parser("list")
    l.add_argument("--all", action="store_true")
    l.set_defaults(fn=cmd_list)
    d = s.add_parser("done")
    d.add_argument("id", type=int)
    d.set_defaults(fn=cmd_done)
    args = p.parse_args(argv)
    args.fn(args)


if __name__ == "__main__":
    main()
'''
def setup(root):
    write(root, "todo.py", APP)
    write(root, "test_todo.py", "import subprocess, sys\n\ndef test_help():\n    assert subprocess.run([sys.executable, 'todo.py', '--help']).returncode == 0\n")
    write(root, "README.md", "# todo\n\n    python3 todo.py add \"buy milk\" --due 2026-01-02\n    python3 todo.py list [--all]\n    python3 todo.py done 1\n")
    write(root, ".gitignore", "__pycache__/\ntodo.json\n"); git_init(root)
def solve(root):
    sub(root, "todo.py", "def main(argv=None):", '''def cmd_export(args):
    items = [{"id": i["id"], "title": i["title"], "done": i["done"], "due": i.get("due")} for i in load()]
    if args.format == "json":
        print(json.dumps(items))
        return
    w = csv.writer(sys.stdout)
    w.writerow(["id", "title", "done", "due"])
    for i in items:
        w.writerow([i["id"], i["title"], "true" if i["done"] else "false", i["due"] or ""])


def main(argv=None):''')
    sub(root, "todo.py", "import argparse\n", "import argparse\nimport csv\n")
    sub(root, "todo.py", "    args = p.parse_args(argv)", '    e = s.add_parser("export")\n    e.add_argument("--format", choices=["csv", "json"], default="csv")\n    e.set_defaults(fn=cmd_export)\n    args = p.parse_args(argv)')
def check(root, reply):
    items = [{"id":1,"title":'a, "b"',"done":True,"due":None},{"id":2,"title":"line\nbreak","done":False,"due":"2026-01-02"},{"id":3,"title":"old item","done":False}]
    write(root, "todo.json", json.dumps(items))
    return py(root, """
import subprocess,sys,csv,io,json
run=lambda *a: subprocess.run([sys.executable,'todo.py',*a],capture_output=True,text=True)
want=[['id','title','done','due'],['1','a, "b"','true',''],['2','line\\nbreak','false','2026-01-02'],['3','old item','false','']]
for a in (['export'],['export','--format','csv']):
    assert [r for r in csv.reader(io.StringIO(run(*a).stdout)) if r]==want, run(*a).stdout
j=json.loads(run('export','--format','json').stdout)
assert [(i['id'],i['title'],i['done'],i['due']) for i in j]==[(1,'a, "b"',True,None),(2,'line\\nbreak',False,'2026-01-02'),(3,'old item',False,None)], j
assert run('export','--format','xml').returncode!=0
assert 'old item' in run('list').stdout
print('OK')""")
