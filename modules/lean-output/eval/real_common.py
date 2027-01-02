"""Helpers for the tasks on real projects (scripts/fetch-eval-repos.sh gets them)."""
import ast, os, re, shutil, tempfile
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

def original_tests(root, name, folder="tests"):
    """Put the untouched upstream tests next to the project, so edits to the visible ones do not matter."""
    d = Path(root) / ("hidden_tests" if folder == "test" else ".hidden_tests"); shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(SRC / name / folder, d, symlinks=True, ignore=shutil.ignore_patterns("__pycache__", "mypy_test_cases")); return d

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

def cjs(root, code):
    rc, out = env_sh(root, {"NODE_ENV": "test"}, "node", "-e", code)
    return rc == 0 and out.strip().endswith("OK"), out[-400:]

def mocha(root, tests="test"):
    rc, out = env_sh(root, {}, "npx", "mocha", "--exit", "--require", f"./{Path(tests).name}/support/env", "--reporter", "dot", "--check-leaks", f"{Path(tests).name}/", f"{Path(tests).name}/acceptance/")
    shutil.rmtree(Path(root) / "hidden_tests", ignore_errors=True)
    return rc == 0, out[out.find("failing"):][:300]

def upstream_pytest(root, name):
    """Upstream tests in a copy of the project, under their own folder name (some tests look at it)."""
    with tempfile.TemporaryDirectory() as d:
        shutil.copytree(root, d, dirs_exist_ok=True, symlinks=True, ignore=shutil.ignore_patterns(".git", "tests", "__pycache__"))
        shutil.copytree(SRC / name / "tests", Path(d) / "tests", ignore=shutil.ignore_patterns("__pycache__")); return click_tests(d)

def drop_py_tests(root, rel, names):
    """Delete test functions by name, with their decorators."""
    t = read(root, rel); lines = t.splitlines(True); left = set(names)
    nodes = [n for n in ast.walk(ast.parse(t)) if isinstance(n, ast.FunctionDef) and n.name in names]
    for n in sorted(nodes, key=lambda n: -n.lineno): del lines[min([n.lineno, *(d.lineno for d in n.decorator_list)]) - 1:n.end_lineno]; left -= {n.name}
    assert not left, left
    write(root, rel, "".join(lines))
