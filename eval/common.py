"""Helpers for the task files. Hidden checks run on a finished project copy and return (ok, why)."""
import ast, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
WORK = Path(os.environ.get("EVAL_WORK", "/root/evalwork")); BASE = WORK / "base"; VENV = WORK / "venv"
ENV = {**{k: os.environ[k] for k in ("HOME", "LANG") if k in os.environ}, "PATH": f"{VENV}/bin:{Path(shutil.which('node')).parent}:/usr/local/bin:/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1", "LANG": "C.UTF-8", "DJANGO_TEST_PROCESSES": "1"}

def read(root, rel):
    try: return (Path(root) / rel).read_text()
    except OSError: return ""
def write(root, rel, text): p = Path(root) / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text)
def sub(root, rel, old, new, n=1):
    t = read(root, rel); assert t.count(old) == n, f"{rel}: expected {n} matches for {old[:80]!r}, got {t.count(old)}"; write(root, rel, t.replace(old, new))
SALT = {"PATH": ENV["PATH"].replace(str(VENV), str(WORK / "venv-salt"), 1)}  # salt needs its own test tools
def sh(root, *cmd, env={}, timeout=300):
    try: r = subprocess.run([str(c) for c in cmd], cwd=root, capture_output=True, text=True, errors="replace", timeout=timeout, env=ENV | env, stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired: return 124, "timeout"
    return r.returncode, r.stdout + r.stderr
def git(root, *a): subprocess.run(["git", "-c", "user.name=dev", "-c", "user.email=dev@example.com", *a], cwd=root, check=True, capture_output=True)

def project(root, name):
    """A fresh copy of a project, with a one-commit history."""
    subprocess.run(["cp", "-a", "--reflink=auto", f"{BASE / name}/.", str(root)], check=True)
    nm = WORK / "node" / name / "node_modules"
    if nm.exists(): os.symlink(nm, Path(root) / "node_modules")
def commit(root):
    """The planted state becomes the only commit, so no diff or log shows it."""
    git(root, "add", "-A"); git(root, "commit", "-q", "--amend", "--no-edit", "--allow-empty")
def code(root, text, lang="py", env={}):
    """Hidden code that must print OK at the end."""
    cmd = ["python", "-W", "ignore", "-c", text] if lang == "py" else ["node", "-e", text]
    rc, out = sh(root, *cmd, env=env); return rc == 0 and out.strip().endswith("OK"), out[-500:]
def run(root, *cmd, env={}, timeout=300): rc, out = sh(root, *cmd, env=env, timeout=timeout); return rc == 0, out[-400:]
def all_of(*checks):
    for c in checks:
        ok, why = c()
        if not ok: return False, why
    return True, "ok"
def added(root, *paths):
    """Lines the run added, new files included."""
    base = subprocess.run(["git", "rev-list", "--max-parents=0", "HEAD"], cwd=root, capture_output=True, text=True).stdout.split()[0]
    subprocess.run(["git", "add", "-A", "-N"], cwd=root, capture_output=True)
    out = subprocess.run(["git", "diff", base, "--", *paths], cwd=root, capture_output=True, text=True, errors="replace").stdout
    return "\n".join(l[1:] for l in out.splitlines() if l.startswith("+") and not l.startswith("+++"))
def drop_py_tests(root, rel, names):
    t = read(root, rel); lines = t.splitlines(True); left = set(names)
    nodes = [n for n in ast.walk(ast.parse(t)) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) and n.name in names]
    for n in sorted(nodes, key=lambda n: -n.lineno): del lines[min([n.lineno, *(d.lineno for d in n.decorator_list)]) - 1:n.end_lineno]; left -= {n.name}
    assert not left, left
    write(root, rel, "".join(lines))

# --- pytest projects with a src folder (marshmallow, werkzeug) ---
SRC_ENV = {"PYTHONPATH": "src"}
def pycode(root, text): return code(root, text, env=SRC_ENV)
def tests(root, *paths, env=SRC_ENV, timeout=300): return run(root, "python", "-m", "pytest", "-q", "-x", "-p", "no:cacheprovider", *paths, env=env, timeout=timeout)
def upstream(root, name, *paths, folder="tests", env=SRC_ENV):
    """The project's original tests against the finished code, so edits to the visible ones do not matter."""
    with tempfile.TemporaryDirectory(dir=WORK) as d:
        shutil.copytree(root, d, dirs_exist_ok=True, symlinks=True, ignore=shutil.ignore_patterns(".git", "__pycache__")); shutil.rmtree(Path(d) / folder); shutil.copytree(BASE / name / folder, Path(d) / folder, symlinks=True)
        return tests(d, *(paths or [folder]), env=env)

# --- test results by name, for quality.py ---
def junit(root, cmd, env={}):
    import xml.etree.ElementTree as ET
    f = Path(root) / ".j.xml"; f.unlink(missing_ok=True); _, out = sh(root, *cmd, env=env, timeout=240)
    if not f.exists() and out.lstrip().startswith("<?xml"): f.write_text(out)
    try: tree = ET.parse(f)
    except (OSError, ET.ParseError): return {}
    finally: f.unlink(missing_ok=True)
    return {f"{t.get('file', '')}{t.get('classname')}::{t.get('name')}": not (t.findall("failure") + t.findall("error")) for t in tree.iter("testcase")}
def py_results(root, files, env=SRC_ENV): return junit(root, ["python", "-m", "pytest", "-q", "-p", "no:cacheprovider", "--junitxml=.j.xml", *files], env)
def node_results(root, files): return junit(root, ["node", "--test", "--test-reporter=junit", "--test-reporter-destination=.j.xml", *files])
def django_results(root, files):
    """Results by test name for django's own runner."""
    import re
    _, out = sh(root, "python", "tests/runtests.py", "--parallel=1", "-v", "2", *sorted({re.sub(r"^tests/|\.py$", "", f).replace("/", ".") for f in files}), env={"PYTHONPATH": str(root)}, timeout=240)
    return {m.group(1): m.group(2) == "ok" for m in re.finditer(r"^(\w+ \([\w.]+\)(?: \[.*?\])?)(?:\n[^\n]*?)?? \.\.\. (ok|FAIL|ERROR)", out, re.M)}
