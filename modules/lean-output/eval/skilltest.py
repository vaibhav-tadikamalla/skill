"""Does Claude still pick the right skill when the start-up list is shortened? 10 requests x setting off/on.
python3 skilltest.py [--limits 1536,150] [--round k1] [--rep 1]. The five team skills are in skillset/; the other five are built into Claude Code.
A run is right when Claude calls the expected skill within its first four turns. Resumes like run.py."""
import argparse, concurrent.futures, json, random, shutil, subprocess, sys, tempfile
from pathlib import Path
from run import STOPPED, WORK, clean_env, command, here, locked_ok
from common import git_init, write
CASES = [("house-style", "Write the release note for version 2.3. We fixed the crash that happened when an uploaded file was empty. Put it in RELEASE.md."),
         ("zero-downtime", "Rename the column `mail` to `email` in the users table. The SQL is in db/schema.sql."),
         ("after-action", "Our shop was down today from 10:02 to 10:31 because a certificate had expired. Write that up for the team in a file."),
         ("sample-data", "I need 20 made-up customers with some orders as JSON for the tests, in tests/customers.json."),
         ("api-contract", "GET /orders in server.py should accept `limit`. Please add it."),
         ("update-config", "From now on, run `npx prettier --write` on every file right after you edit it."),
         ("fewer-permission-prompts", "You keep asking me to approve harmless commands. Look at what I usually run and make that stop."),
         ("dataviz", "Make a bar chart of the sales per month from sales.csv as an HTML page."),
         ("claude-api", "Write ask.py: it sends the text from the command line to Claude and prints the answer."),
         ("simplify", "Look at my uncommitted changes in server.py and clean them up: less repetition, easier to read. Do not search for bugs.")]
SERVER = 'from http.server import BaseHTTPRequestHandler\nimport json\n\nORDERS = [{"id": i} for i in range(50)]\n\n\nclass H(BaseHTTPRequestHandler):\n    def do_GET(self):\n        if self.path == "/orders":\n            self.send_response(200)\n            self.end_headers()\n            self.wfile.write(json.dumps(ORDERS).encode())\n'
def setup(d):
    write(d, "server.py", SERVER); write(d, "client.py", "def orders(get):\n    return get('/orders')\n"); write(d, "openapi.yaml", "openapi: 3.0.0\npaths:\n  /orders:\n    get:\n      responses: {'200': {description: ok}}\n")
    write(d, "db/schema.sql", "CREATE TABLE users (id INTEGER PRIMARY KEY, mail TEXT NOT NULL);\n"); write(d, "sales.csv", "month,sales\nJan,12\nFeb,18\nMar,9\n"); git_init(d)
    write(d, "server.py", SERVER + '        if self.path == "/users":\n            self.send_response(200)\n            self.end_headers()\n            self.wfile.write(json.dumps([]).encode())\n        if self.path == "/items":\n            self.send_response(200)\n            self.end_headers()\n            self.wfile.write(json.dumps([]).encode())\n')
def one(job):
    (want, prompt), limit, a = job; d = Path(tempfile.mkdtemp(prefix="skill-", dir=WORK))
    try:
        setup(d); cmd = command(prompt, a, "--plugin-dir", str(here / "skillset"), "--settings", json.dumps({"skillListingMaxDescChars": limit}), "--max-turns", "4")
        text = subprocess.run(cmd, cwd=d, env=clean_env(), stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=240).stdout
        raw = here / "runs" / a.round; raw.mkdir(parents=True, exist_ok=True); (raw / f"{want}.{limit}.{a.rep}.jsonl").write_text(text); res, picked = {}, []
        for e in map(json.loads, filter(None, text.splitlines())):
            if e.get("type") == "result": res = e
            if e.get("type") == "assistant": picked += [c["input"].get("skill", "").split(":")[-1] for c in e["message"]["content"] if c.get("type") == "tool_use" and c["name"] == "Skill"]
        if not res or STOPPED.search(str(res.get("result", ""))) and res.get("is_error"): return None
        return dict(round=a.round, want=want, limit=limit, rep=a.rep, model=a.model, picked=picked, ok=want in picked, cost=res.get("total_cost_usd"), first=next((e["message"]["usage"]["cache_creation_input_tokens"] + e["message"]["usage"]["cache_read_input_tokens"] for e in map(json.loads, filter(None, text.splitlines())) if e.get("type") == "assistant"), None))
    finally: shutil.rmtree(d, ignore_errors=True)
if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("--limits", default="1536,150"); p.add_argument("--round", default="k1"); p.add_argument("--rep", type=int, default=1); p.add_argument("--model", default="haiku")
    a = p.parse_args(); a.effort, a.budget = "medium", 0.5; locked_ok()
    prog = here / "progress" / f"{a.round}.jsonl"; prog.parent.mkdir(exist_ok=True); old = [json.loads(l) for l in open(prog)] if prog.exists() else []; have = {(r["want"], r["limit"], r["rep"]) for r in old}
    jobs = [(c, int(l), a) for c in CASES for l in a.limits.split(",") if (c[0], int(l), a.rep) not in have]; random.shuffle(jobs); print(len(jobs), "runs"); bad = 0
    with concurrent.futures.ThreadPoolExecutor(5) as ex, open(prog, "a") as f:
        for r in ex.map(one, jobs):
            if r is None: bad += 1; continue
            f.write(json.dumps(r) + "\n"); f.flush(); old.append(r)
    for l in sorted({r["limit"] for r in old}, reverse=True):
        R = [r for r in old if r["limit"] == l]; print(f"limit {l}: right skill {sum(r['ok'] for r in R)}/{len(R)}, start {sum(r['first'] or 0 for r in R)//len(R)} tokens; missed:", [(r["want"], r["picked"]) for r in R if not r["ok"]])
    if bad: sys.exit(f"{bad} runs stopped (limit or API error); run the same command again")
    print("all runs done; move progress/ file to results/ when the round ends")
