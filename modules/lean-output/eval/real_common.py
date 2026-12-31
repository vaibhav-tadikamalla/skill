"""Helpers for the tasks on real projects (scripts/fetch-eval-repos.sh gets them)."""
import os, re, shutil
from common import *
SRC = Path(__file__).resolve().parent.parent / ".sources/real"
PY = {"PYTHONPATH": "src", "PYTHONDONTWRITEBYTECODE": "1"}

def project(root, name):
    src = SRC / name; assert src.exists(), "run scripts/fetch-eval-repos.sh"
    shutil.copytree(src, root, dirs_exist_ok=True, symlinks=True, ignore=shutil.ignore_patterns(".git", "node_modules", "__pycache__", ".pytest_cache"))
    if (src / "node_modules").exists(): os.symlink(src / "node_modules", Path(root) / "node_modules")

def env_sh(root, env, *cmd, timeout=200):
    r = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=timeout, env=os.environ | env)
    return r.returncode, r.stdout + r.stderr

def click_code(root, code):
    rc, out = env_sh(root, PY, sys.executable, "-B", "-W", "error", "-c", code)
    return rc == 0 and out.strip().endswith("OK"), out[-400:]

def click_tests(root, tests="tests"):
    rc, out = env_sh(root, PY, sys.executable, "-m", "pytest", "-q", "-x", "-p", "no:cacheprovider", str(tests))
    return rc == 0, out[-300:]

def original_tests(root, name):
    """Put the untouched upstream tests next to the project, so edits to the visible ones do not matter."""
    d = Path(root) / ".hidden_tests"; shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(SRC / name / "tests", d, symlinks=True, ignore=shutil.ignore_patterns("__pycache__")); return d

def node_tests(root):
    rc, out = env_sh(root, {}, "node", "--test")
    bad = re.findall(r"^\s*not ok.*", out, re.M)
    return rc == 0, " ".join(bad[:3])[-300:] or out[-200:]

def all_of(*checks):
    """Each check is a function returning (ok, why). The first failure is the result."""
    for c in checks:
        ok, why = c()
        if not ok: return False, why
    return True, "ok"

def changed(root, *paths):
    rc, out, _ = sh(root, "git", "rev-list", "--max-parents=0", "HEAD"); base = out.split()[0]
    sh(root, "git", "add", "-A", "-N"); _, out, _ = sh(root, "git", "diff", base, "--", *paths)
    return "\n".join(l[1:] for l in out.splitlines() if l.startswith("+") and not l.startswith("+++"))

def drop_test(root, rel, title):
    """Delete one test('title', ...) block from a JavaScript test file."""
    t = read(root, rel); hit = re.search(r"^([ ]*)(?:test|it)\(\s*['\"`]" + re.escape(title), t, re.M); assert hit, title
    end = t.index("\n" + hit[1] + "});\n", hit.start()) + len("\n" + hit[1] + "});\n")
    write(root, rel, t[:hit.start()].rstrip("\n") + "\n" + t[end:])
