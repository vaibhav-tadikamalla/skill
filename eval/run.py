"""Runs whole Claude Code sessions on tasks and records cost, tokens, time and pass/fail.
python3 run.py --round NAME --set dev|exam --arms plain,thrifty [--model sonnet] [--reps 2] [--only t1,t2] [--count 12] [--jobs 4]
The same command again runs only what is missing. Runs stopped by a usage limit or a server error are not results and are done again.
Each run sees its project at /work/app and nothing else of the tests: the checks, clean copies, other runs and this repository are hidden."""
import argparse, concurrent.futures as cf, hashlib, importlib.util, json, os, random, re, shutil, subprocess, sys, tempfile, threading, time
from pathlib import Path
here = Path(__file__).resolve().parent; sys.path.insert(0, str(here)); sys.dont_write_bytecode = True
from common import BASE, ENV, VENV, WORK
REPO = here.parent; ARMS = WORK / "arms"; RUNS = WORK / "runs"; LOGS = WORK / "logs"; ROOM = Path("/work")
MIND = "--disable-warning=ExperimentalWarning"
KEEP = re.compile(r"^(ANTHROPIC_.*|CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST|CLAUDE_SESSION_INGRESS_TOKEN_FILE|https?_proxy|no_proxy|HTTPS?_PROXY|NO_PROXY|NODE_EXTRA_CA_CERTS|SSL_CERT_FILE)$")
STOPPED = re.compile(r"usage limit|hit your .{0,20}limit|limit reached|rate.?limit|overloaded|API Error|Credit balance", re.I)

def load(f): s = importlib.util.spec_from_file_location(f.stem, f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m

def arm(name, model):
    """(claude arguments, environment, commands to run first, what shows that the arm was active)"""
    if name == "plain": return [], {}, [], None
    if name == "rivals":  # Ponytail as a whole plugin, and CodeGraph as its installer sets it up: MCP server and prompt hook
        e = {"DO_NOT_TRACK": "1", "CODEGRAPH_TELEMETRY": "0", "RIVAL_BIN": f"{WORK}/rivals/node_modules/.bin"}
        return ["--plugin-dir", str(ARMS / "ponytail"), "--mcp-config", str(ARMS / "codegraph/mcp.json"), "--allowedTools", "mcp__codegraph"], e, [["cp", str(ARMS / "codegraph/settings.json"), str(ARMS / "codegraph/CLAUDE.md"), "/work/cfg/"], ["codegraph", "init", "/work/app"]], "ponytail"
    d = ARMS / name; assert (d / ".claude-plugin/plugin.json").exists(), f"no plugin in {d}"
    if not (d / "dist/thrifty.mjs").exists(): return ["--plugin-dir", str(d)], {}, [], "hook"
    # claude -p does not tell the start hook which model runs, a normal window does. Here the test says it.
    e = {"THRIFTY_DATA": "/work/data", "THRIFTY_PROFILE": "small" if "haiku" in model else "standard"}
    extra = json.loads((d / "env.json").read_text()) if (d / "env.json").exists() else {}
    return ["--plugin-dir", str(d)], e | extra, [["sleep", "2.5"], ["node", MIND, str(d / "dist/thrifty.mjs"), "index", "/work/app"]], "hook"

def session(rundir, prompt, a, args, env, pre, resume=None):
    """One claude process inside its own room."""
    cmd = ["claude", "-p", prompt, "--model", a.model, "--effort", a.effort, "--output-format", "stream-json", "--verbose", "--include-hook-events", "--setting-sources", "user", "--strict-mcp-config",
           "--permission-mode", "acceptEdits", "--allowedTools", "Bash", "Read", "Edit", "Write", "Grep", "Glob", "--disallowedTools", "Agent", "Task", "WebFetch", "WebSearch", "--max-budget-usd", str(a.budget), *args]
    if resume: cmd += ["--resume", resume]
    hide = [REPO, BASE, LOGS, RUNS, WORK / "dl", WORK / "npm", Path("/root/.claude/projects"), Path("/tmp")]
    script = f"mount --bind '{rundir}' {ROOM} && " + " && ".join(f"mount -t tmpfs none '{h}'" for h in hide if h.exists()) + " && cd /work/app && " + "".join(" ".join(f"'{x}'" for x in p) + " >/work/pre.log 2>&1 && " for p in pre) + 'exec "$@"'
    e = ENV | {k: v for k, v in os.environ.items() if KEEP.match(k)} | {"CLAUDE_CONFIG_DIR": "/work/cfg", "HOME": "/work/home"} | env
    if "RIVAL_BIN" in e: e["PATH"] = f"{e.pop('RIVAL_BIN')}:{e['PATH']}"
    p = subprocess.Popen(["unshare", "-m", "sh", "-c", script, "sh", *cmd], env=e, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, errors="replace", start_new_session=True)
    try: out, err = p.communicate(timeout=a.timeout); return out, err, ""
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, 9); out, err = p.communicate(); return out, err, "timeout"

def one(job):
    name, task, rep, a = job; m = load(task); rundir = Path(tempfile.mkdtemp(prefix="r-", dir=RUNS)); app = rundir / "app"; app.mkdir()
    (rundir / "cfg").mkdir(); (rundir / "home").mkdir(); log = LOGS / a.round; log.mkdir(parents=True, exist_ok=True); tag = f"{task.stem}.{name}.{rep}"
    try:
        m.setup(app); (app / ".git/info/exclude").open("a").write(".codegraph/\nnode_modules\n__pycache__/\n.pytest_cache/\n"); args, env, pre, mark = arm(name, a.model); env = getattr(m, "RUN_ENV", {}) | env; text, results, sid, err, late = "", [], None, "", ""; t0 = time.time()
        for i, prompt in enumerate(getattr(m, "CHAT", None) or [m.PROMPT]):
            out, err, late = session(rundir, prompt, a, args, env, pre if not i else [], sid); text += out
            res = next((d for d in map(parse, reversed(out.splitlines())) if d.get("type") == "result"), {}); results.append(res); sid = res.get("session_id")
            if not late and (not res or res.get("is_error") and STOPPED.search(str(res.get("result")))): return dict(stopped=f"{tag}: {str(res.get('result') or err)[-300:]}", hard=bool(re.search("limit|Credit", str(res.get("result")), re.I)))
            if late or res.get("is_error"): break
        secs = round(time.time() - t0, 1); (log / f"{tag}.jsonl").write_text(text)
        subprocess.run(["git", "add", "-A"], cwd=app, capture_output=True); (log / f"{tag}.patch").write_bytes(subprocess.run(["git", "diff", "--binary", "--cached", "HEAD"], cwd=app, capture_output=True).stdout)
        for c in rundir.glob("cfg/projects/*/memory/**/*.md"): (log / f"{tag}.memory").open("a").write(c.read_text())
        (log / f"{tag}.full.jsonl").write_text("".join(c.read_text() for c in sorted(rundir.glob("cfg/projects/**/*.jsonl"), key=lambda c: c.stat().st_mtime)))  # exact tokens per step, thinking and helpers included
        shutil.rmtree(app / ".codegraph", ignore_errors=True)  # a socket in there breaks copies of the project
        reply = str(results[-1].get("result", "")); ok, why = (False, "timeout") if late else m.check(app, reply)
        u = lambda k: sum((r.get("usage") or {}).get(k) or 0 for r in results)
        billed = max(r.get("total_cost_usd") or 0 for r in results); guess = {} if billed else {"cost_from_log": True}
        return guess | dict(round=a.round, task=task.stem, arm=name, rep=rep, model=a.model, ok=ok, why="" if ok else why.strip()[-300:], cost=billed or round(seen_cost(text, a.model), 5), turns=sum(r.get("num_turns") or 0 for r in results),
                    inp=u("input_tokens"), cache_write=u("cache_creation_input_tokens"), cache_read=u("cache_read_input_tokens"), out=u("output_tokens"), models=by_model(results), secs=secs, api_secs=round(sum(r.get("duration_ms") or 0 for r in results) / 1000, 1), reply=len(reply), used=None if not mark else any(d.get("subtype") == "hook_response" and d.get("output") for d in map(parse, text.splitlines())) or len(by_model(results)) > 1, looks=text.count('__second_look","input"'))
    except Exception as e: return dict(stopped=f"{tag}: runner fault {e!r}"[:400], hard=True)
    finally: shutil.rmtree(rundir, ignore_errors=True)

def by_model(results):
    """Dollars per model. Each later request of a chat repeats the sum so far, so the largest value counts."""
    o = {}
    for r in results:
        for k, v in (r.get("modelUsage") or {}).items(): k = next((f for f in ("haiku", "sonnet", "opus") if f in k), k); o[k] = round(max(o.get(k, 0), v.get("costUSD") or 0), 5)
    return o

def parse(l):
    try: return json.loads(l)
    except ValueError: return {}

PRICE = {"sonnet": (2, 4, .1, 10), "haiku": (.1, .2, .01, .5)}  # dollars per million: new, written to cache, read from cache, output
def seen_cost(text, model):
    """A run killed by its time limit sends no bill. This counts its steps from the log, so it is never recorded as free. Output is short in the log, so text length / 4 is used when larger."""
    steps = {}
    for d in map(parse, text.splitlines()):
        m = d.get("message") or {}
        if d.get("type") == "assistant" and m.get("usage"): s = steps.setdefault(m["id"], [m["usage"], 0]); s[1] += len(json.dumps(m.get("content")))
    p = next(v for k, v in PRICE.items() if k in model); g = lambda u, k: u.get(k) or 0
    return sum(g(u, "input_tokens") * p[0] + g(u, "cache_creation_input_tokens") * p[1] + g(u, "cache_read_input_tokens") * p[2] + max(g(u, "output_tokens"), n / 4) * p[3] for u, n in steps.values()) / 1e6

def main():
    p = argparse.ArgumentParser(); p.add_argument("--round", required=True); p.add_argument("--set", default="dev"); p.add_argument("--arms", required=True); p.add_argument("--reps", type=int, default=2); p.add_argument("--model", default="sonnet")
    p.add_argument("--effort", default="medium"); p.add_argument("--only"); p.add_argument("--count", type=int, default=0); p.add_argument("--jobs", type=int, default=4); p.add_argument("--budget", type=float, default=3); p.add_argument("--timeout", type=int, default=900)
    a = p.parse_args(); [d.mkdir(parents=True, exist_ok=True) for d in (RUNS, LOGS, ROOM, here / "results")]
    lock = here / a.set / "LOCK.sha256"
    if lock.exists():
        for l in lock.read_text().splitlines():
            h, f = l.split(None, 1)
            if hashlib.sha256((here / f).read_bytes()).hexdigest() != h: sys.exit(f"{f} changed after it was locked")
    tasks = [t for t in sorted((here / a.set).glob("*.py")) if not a.only or t.stem.split("_")[0] in a.only.split(",") or t.stem in a.only.split(",")]
    file = here / "results" / f"{a.round}.jsonl"; old = [json.loads(l) for l in open(file)] if file.exists() else []; have = {(r["arm"], r["task"], r["rep"]) for r in old}
    todo = [(n, t, r, a) for r in range(1, a.reps + 1) for t in tasks for n in a.arms.split(",") if (n, t.stem, r) not in have]
    random.shuffle(todo); todo.sort(key=lambda j: j[2]); now = todo[:a.count or None]; print(f"{len(have)} done, {len(todo)} missing, {len(now)} now", flush=True)
    stop = threading.Event()
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        for f in cf.as_completed([ex.submit(lambda j: dict(stopped="not started") if stop.is_set() else one(j), j) for j in now]):
            r = f.result()
            if "stopped" in r:
                if r.get("hard"): stop.set()
                print("STOPPED", r["stopped"], flush=True); continue
            with open(file, "a") as o: o.write(json.dumps(r) + "\n")
            print(f"{r['task']:<24}{r['arm']:<12}{r['rep']} {'pass' if r['ok'] else 'FAIL'} ${r['cost']:.4f} turns={r['turns']} out={r['out']} {r['secs']}s used={r['used']} {r['why'][:160]!r}", flush=True)
if __name__ == "__main__": main()
