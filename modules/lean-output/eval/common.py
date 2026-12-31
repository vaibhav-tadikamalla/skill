"""Helpers for the task files. Standard library only; every project is generated from a fixed seed."""
import json, os, random, subprocess, sys
from pathlib import Path

def write(root, rel, text):
    p = Path(root) / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text)

def read(root, rel):
    try: return (Path(root) / rel).read_text()
    except OSError: return ""

def sub(root, rel, old, new):
    t = read(root, rel)
    assert t.count(old) == 1, f"{rel}: expected one match for {old!r}, got {t.count(old)}"
    write(root, rel, t.replace(old, new))

def sh(root, *cmd, timeout=60, stdin=None):
    r = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=timeout, input=stdin)
    return r.returncode, r.stdout, r.stderr

def py(root, code):
    """Run hidden check code in the project. The code must print OK at the end."""
    rc, out, err = sh(root, sys.executable, "-B", "-c", code)
    ok = rc == 0 and out.strip().endswith("OK")
    return ok, "ok" if ok else (err or out)[-400:]

def js(root, code):
    rc, out, err = sh(root, "node", "--input-type=module", "-e", code)
    ok = rc == 0 and out.strip().endswith("OK")
    return ok, "ok" if ok else (err or out)[-400:]

def git(root, *a):
    subprocess.run(["git", "-c", "user.name=dev", "-c", "user.email=dev@example.com", *a], cwd=root, check=True, capture_output=True)

def git_init(root, msg="initial"):
    git(root, "init", "-q", "-b", "main"); git(root, "add", "-A"); git(root, "commit", "-qm", msg)

def unchanged(root, *paths):
    """True when the paths are identical to the first commit on main."""
    rc, out, _ = sh(root, "git", "rev-list", "--max-parents=0", "HEAD")
    rc, out, _ = sh(root, "git", "diff", "--name-only", out.split()[0], "--", *paths)
    return rc == 0 and not out.strip()

def load_json(root, rel):
    try: return json.loads(read(root, rel))
    except ValueError: return None
