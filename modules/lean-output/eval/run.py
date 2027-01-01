"""Runs tasks with `claude -p` for several arms and records cost, tokens, turns, time, pass/fail and module use.

python3 run.py --arms plain,lean --reps 2 --model haiku --round r1 [--set real] [--only d1,d5] [--count 10] [--plugin DIR]
While a round runs, its results are in progress/<round>.jsonl (gitignored). The same command again runs only what is missing.
When nothing is missing the file moves to results/. A run stopped by a usage limit or an API error is not a result and is run again.
"""
import argparse, collections, concurrent.futures, hashlib, importlib.util, json, os, random, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path
here = Path(__file__).resolve().parent; sys.path.insert(0, str(here)); sys.dont_write_bytecode = True
MODULE = here.parent
WORK = Path.home() / "lean-eval"; WORK.mkdir(exist_ok=True)  # outside the repo
# Every run gets its own empty /tmp (Linux, root), so parallel runs cannot read each other's logs.
PRIVATE_TMP = ["unshare", "-m", "sh", "-c", 'mount -t tmpfs tmpfs /tmp && exec "$@"', "sh"]
SETTING = '{"skillListingMaxDescChars":150}'  # what the opt-in setup wrote up to round w1
SETTING_400 = '{"skillListingMaxDescChars":400}'  # what it writes now
KEEP_ENV = ("HOME", "HTTPS_PROXY", "https_proxy", "NO_PROXY", "no_proxy", "NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE")

PLUGINS = {}

def locked_ok():
    for line in (here / "LOCK.sha256").read_text().splitlines():
        h, f = line.split(None, 1)
        if hashlib.sha256((here / f).read_bytes()).hexdigest() != h: sys.exit(f"{f} changed after it was locked")

STOPPED = re.compile(r"usage limit|hit your .{0,20}limit|limit reached|rate.?limit|overloaded|API Error|Credit balance", re.I)

def clean_env(): return {k: os.environ[k] for k in KEEP_ENV if k in os.environ} | {"PATH": f"{Path(shutil.which('node')).parent}:/usr/local/bin:/usr/bin:/bin", "LANG": "C.UTF-8", "PYTHONDONTWRITEBYTECODE": "1", "IS_SANDBOX": "1"}

def command(prompt, a, *extra):
    return [*PRIVATE_TMP, "claude", "-p", prompt, "--model", a.model, "--effort", a.effort, "--output-format", "stream-json", "--verbose", "--include-hook-events",
            "--setting-sources", "", "--strict-mcp-config", "--permission-mode", "bypassPermissions", "--max-budget-usd", str(a.budget), *extra]

def load(f):
    s = importlib.util.spec_from_file_location(f.stem, f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m

def arm_args(arm, tmp, plugin):
    """Returns (extra claude arguments, extra environment)."""
    if arm == "plain": return [], {}
    if arm == "lean": return ["--plugin-dir", str(plugin)], {}
    if arm == "setting": return ["--settings", SETTING], {}
    if arm == "lean+set": return ["--plugin-dir", str(plugin), "--settings", SETTING], {}
    if arm == "set400": return ["--settings", SETTING_400], {}
    if arm == "lean+400": return ["--plugin-dir", str(plugin), "--settings", SETTING_400], {}
    if arm == "ponytail":  # its rule text through our own hook; its own scripts (map, status line) are not run
        d = tmp / "arm-ponytail"; (d / ".claude-plugin").mkdir(parents=True, exist_ok=True); (d / "hooks").mkdir(exist_ok=True)
        (d / ".claude-plugin/plugin.json").write_text('{"name":"arm-ponytail","version":"0.0.1","description":"text arm"}')
        text = MODULE / ".sources/ponytail/skills/ponytail/SKILL.md"; assert text.exists(), "run scripts/fetch-sources.sh"
        (d / "hooks/hooks.json").write_text(json.dumps({"hooks": {"SessionStart": [{"hooks": [{"type": "command", "command": "node", "args": [str(here / "text-arm.mjs"), str(text)]}]}]}}))
        return ["--plugin-dir", str(d)], {}
    name, _, s = arm.partition("+")  # a plugin version given with --plugins name=folder, with or without the setting
    if name in PLUGINS and s in ("", "400"): return ["--plugin-dir", str(PLUGINS[name])] + (["--settings", SETTING_400] if s else []), {}
    sys.exit(f"unknown arm {arm}")

def one(job):
    arm, task, rep, a, tmp = job
    m = load(task); work = Path(tempfile.mkdtemp(prefix="work-", dir=WORK)); raw = here / "runs" / a.round; raw.mkdir(parents=True, exist_ok=True)
    try:
        m.setup(work); extra, env2 = arm_args(arm, tmp, a.plugin)
        env, cmd = clean_env() | env2, command(m.PROMPT, a, *extra)
        t0 = time.time()
        try: out = subprocess.run(cmd, cwd=work, env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=a.timeout); text, err = out.stdout, out.stderr
        except subprocess.TimeoutExpired as e: text, err = (e.stdout or b"").decode(), "timeout"
        secs = round(time.time() - t0, 1)
        (raw / f"{task.stem}.{arm}.{rep}.jsonl").write_text(text)
        res, used, tools = {}, False, 0
        for line in text.splitlines():
            try: d = json.loads(line)
            except ValueError: continue
            if d.get("type") == "result": res = d
            if d.get("subtype") == "hook_response" and "additionalContext" in json.dumps(d): used = True
            if d.get("type") == "assistant":
                for c in d["message"]["content"]:
                    if c.get("type") == "tool_use": tools += 1
        if err != "timeout" and (not res or res.get("is_error") and STOPPED.search(str(res.get("result", "")))): return dict(task=task.stem, arm=arm, rep=rep, stopped=str(res.get("result") or err)[-200:])
        # the finished project as a patch, taken before the check touches it (quality.py reads it)
        base = subprocess.run(["git", "rev-list", "--max-parents=0", "HEAD"], cwd=work, capture_output=True, text=True).stdout.split()[:1]
        if base:
            subprocess.run(["git", "add", "-A"], cwd=work, capture_output=True)
            (raw / f"{task.stem}.{arm}.{rep}.patch").write_bytes(subprocess.run(["git", "diff", "--binary", "--cached", base[0]], cwd=work, capture_output=True).stdout)
        u = res.get("usage", {}); ok, why = m.check(work, str(res.get("result", "")))
        return dict(round=a.round, arm=arm, task=task.stem, rep=rep, model=a.model, ok=ok, why=why.strip()[-160:], cost=res.get("total_cost_usd"), turns=res.get("num_turns"), tools=tools,
                    inp=u.get("input_tokens"), cache_write=u.get("cache_creation_input_tokens"), cache_read=u.get("cache_read_input_tokens"), out=u.get("output_tokens"),
                    think=u.get("output_tokens_details", {}).get("thinking_tokens"), reply_chars=len(str(res.get("result", ""))), secs=secs, used=used, end=res.get("subtype") or err[-160:])
    finally: shutil.rmtree(work, ignore_errors=True)

if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("--arms", default="plain,lean"); p.add_argument("--reps", type=int, default=1); p.add_argument("--first-rep", type=int, default=1)
    p.add_argument("--model", default="haiku"); p.add_argument("--effort", default="medium"); p.add_argument("--round", required=True); p.add_argument("--only"); p.add_argument("--locked", action="store_true")
    p.add_argument("--plugin", type=Path, default=MODULE); p.add_argument("--budget", type=float, default=1); p.add_argument("--timeout", type=int, default=420); p.add_argument("--parallel", type=int, default=4); p.add_argument("--yes-over-40", action="store_true")
    p.add_argument("--plugins", default="", help="name=folder,... gives extra arms: name and name+400"); p.add_argument("--set", default="tasks"); p.add_argument("--count", type=int, default=0, help="at most this many runs now")
    a = p.parse_args(); locked_ok(); PLUGINS.update((n, Path(d).resolve()) for n, d in (x.split("=") for x in a.plugins.split(",") if x))
    for n, d in PLUGINS.items(): assert (d / ".claude-plugin/plugin.json").exists(), f"{n}: no plugin in {d}"
    tasks = sorted((here / ("locked" if a.locked else a.set)).glob("*.py"))
    if a.only: tasks = [t for t in tasks if t.stem.split("_")[0] in a.only.split(",")]
    tmp = Path(tempfile.mkdtemp(prefix="arms-", dir=WORK)); done, prog = here / "results" / f"{a.round}.jsonl", here / "progress" / f"{a.round}.jsonl"
    if done.exists(): sys.exit(f"round {a.round} is finished")
    prog.parent.mkdir(exist_ok=True); old = [json.loads(l) for l in open(prog)] if prog.exists() else []
    jobs = [(arm, t, r, a, tmp) for r in range(a.first_rep, a.first_rep + a.reps) for t in tasks for arm in a.arms.split(",")]
    if len(jobs) > 40 and not a.yes_over_40: sys.exit(f"{len(jobs)} runs is over the limit of 40 per round")
    have = {(r["arm"], r["task"], r["rep"]) for r in old}; todo = [j for j in jobs if (j[0], j[1].stem, j[2]) not in have]
    random.shuffle(todo); todo.sort(key=lambda j: j[2]); now = todo[:a.count or None]  # mixed order, first all runs of repeat 1
    print(f"{len(jobs)} runs in the round, {len(jobs) - len(todo)} done, {len(now)} now", flush=True); stop = left = 0
    with concurrent.futures.ThreadPoolExecutor(a.parallel) as ex, open(prog, "a") as f:
        for fut in concurrent.futures.as_completed([ex.submit(lambda j: {"stopped": "skipped"} if stop else one(j), j) for j in now]):
            r = fut.result()
            if "stopped" in r: left += 1; stop = 1; print("STOPPED", r, flush=True); continue
            f.write(json.dumps(r) + "\n"); f.flush()
            print(f"{r['task']:<24}{r['arm']:<9}{r['rep']} {'pass' if r['ok'] else 'FAIL'} ${r['cost'] or 0:.4f} turns={r['turns']} out={r['out']} {r['secs']}s used={r['used']} {'' if r['ok'] else r['why']}", flush=True)
    shutil.rmtree(tmp, ignore_errors=True)
    if len(todo) == len(now) and not left: done.parent.mkdir(exist_ok=True); shutil.move(prog, done); print("round finished ->", done)
