"""Where does the money go? Splits every token of finished runs by cause, from the full transcripts. No model. python3 xray.py ROUND ARM [--tasks t1,t2] [--each]
Exact: tokens and price of every step, thinking tokens. Shared out by text length inside one step: what the newly written text and the output consist of.
A written token is charged once as written text and again as cached text in every later step of its chat."""
import json, re, sys
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
here = Path(__file__).resolve().parent; sys.path.insert(0, str(here))
from common import BASE
from run import LOGS, PRICE, load, parse
RUNNER = re.compile(r"pytest|runtests|node --test|unittest|npm (run )?test|npx |borp|tap "); EDIT = re.compile(r"<<\s*['\"]?\w+|sed -i|apply_patch|git apply")
PREFIX = re.compile(r"^(?:[\w./-]+[:-])?\d+[:\t-]\s?|^\s*\d+[\t→]"); HIT = re.compile(r"^(?:[\w./-]+\.\w+[:-])?\d+[:-]")
@lru_cache(None)
def code_lines(repo):
    s = set()
    for f in (BASE / repo).rglob("*"):
        if f.suffix in (".py", ".js", ".ts", ".md", ".rst", ".txt", ".json", ".toml", ".cfg", ".html", ".yml", ".go", ".rb") and ".git/" not in str(f) and "node_modules" not in str(f) and f.is_file() and f.stat().st_size < 2e6:
            s.update(l.strip() for l in f.read_text(errors="ignore").splitlines())
    return s
def text_of(c): return c if isinstance(c, str) else "".join(b.get("text", "") for b in c or [] if isinstance(b, dict))
def split_result(cmd, out, lines, seen, tool):
    """characters of one tool result by cause"""
    r = defaultdict(int); runner = bool(RUNNER.search(cmd)); new = []
    for l in out.splitlines():
        n = len(l) + 1; bare = PREFIX.sub("", l).strip(); big = len(bare) > 14
        if big and bare in seen["edit"]: r["re-reading lines it wrote itself"] += n
        elif bare in lines:
            if big and bare in seen["read"]: r["repeated reads of the same lines"] += n
            else: r["search results" if tool == "Grep" or HIT.match(l) and re.search(r"\bgrep|\brg\b", cmd) else "first reads"] += n
            if big: new.append(bare)
        elif runner: r["test output"] += n
        else: r["other output (git, ls, errors)"] += n
    seen["read"].update(new); return r
def split_call(b):
    i = b["input"]
    if b["name"] in ("Edit", "Write", "MultiEdit"): return {"edits": 1}, "edit"
    cmd = str(i.get("command", ""))
    if not EDIT.search(cmd): return {"search and test commands": 1}, "cmd"
    inside, total = 0, max(len(cmd), 1)
    for m in re.finditer(r"<<-?\s*['\"]?(\w+)['\"]?[^\n]*\n(.*?)\n\1\b", cmd, re.S): inside += len(m.group(2))
    share = max(inside / total, .5 if "sed -i" in cmd else 0); return {"edits": share, "search and test commands": 1 - share}, "edit"
def account(path, repo, model):
    p = next(v for k, v in PRICE.items() if k in model); lines = code_lines(repo); rows = [parse(l) for l in open(path)]
    cost = defaultdict(float); info = defaultdict(float); step = {}; order = []; pend = defaultdict(float); calls = {}; seen = {"read": set(), "edit": set()}; written = []
    for d in rows:
        m = d.get("message") or {}; a = d.get("attachment") or {}; c = m.get("content")
        if d.get("isSidechain"): continue
        if d["type"] == "attachment" and a.get("type") not in ("prompt_snapshot", "hook_success"):
            k = {"skill_listing": "start: skill list", "hook_additional_context": "start: thrifty's rules", "budget_usd": "test bench only (budget note)"}.get(a["type"], "start: other notes")
            pend[k] += len(text_of(a.get("content")) if isinstance(a.get("content"), str) else json.dumps(a))
        elif d["type"] == "user":
            if isinstance(c, str): pend["the request itself"] += len(c)
            for b in c if isinstance(c, list) else []:
                if b.get("type") == "text": pend["the request itself"] += len(b["text"])
                if b.get("type") != "tool_result": continue
                name, cmd, kind, mid = calls.get(b.get("tool_use_id"), ("", "", "", "")); out = text_of(b.get("content"))
                for k, v in split_result(cmd, out, lines, seen, name).items(): pend[k] += v
                if kind == "edit" and (b.get("is_error") and not RUNNER.search(cmd) or re.search(r"String to replace not found|has not been read|AssertionError: (expected|no match|0)|assert .*count|not found in file", out)): info["failed edits"] += 1; info["failed edit cost"] += len(json.dumps(cmd)) / 3.2 * p[3] / 1e6
        elif d["type"] == "assistant" and m.get("usage"):
            u = m["usage"]; i = m["id"]
            if i not in step:
                step[i] = defaultdict(float); order.append((i, u)); n = len(order); tot = sum(pend.values()) or 1; w = u.get("cache_creation_input_tokens") or 0
                written.append({k: w * v / tot for k, v in pend.items()}); pend = defaultdict(float)
                cost["new input"] += u.get("input_tokens", 0) * p[0] / 1e6; info["shared start read"] = info["shared start read"] or u.get("cache_read_input_tokens", 0)
            for b in c or []:
                if b["type"] == "tool_use":
                    parts, kind = split_call(b); s = json.dumps(b["input"]); cmd = str(b["input"].get("command", s)); calls[b["id"]] = (b["name"], cmd, kind, i); info["calls"] += 1
                    for k, v in parts.items(): step[i][k] += v * len(s)
                    if kind == "edit": seen["edit"].update(l.strip() for l in (cmd if b["name"] == "Bash" else "\n".join(str(v) for v in b["input"].values())).splitlines() if len(l.strip()) > 14)
                    pend["Claude's own steps, sent back"] += len(s)
                elif b["type"] == "text": step[i]["reply and remarks"] += len(b["text"]); pend["Claude's own steps, sent back"] += len(b["text"])
                elif b["type"] == "thinking": pend["Claude's own steps, sent back"] += 3.5 * ((u.get("output_tokens_details") or {}).get("thinking_tokens") or 0)
    n = len(order); again = 0
    for j, (i, u) in enumerate(order):
        think = (u.get("output_tokens_details") or {}).get("thinking_tokens") or 0; out = u.get("output_tokens", 0) - think; tot = sum(step[i].values()) or 1
        cost["thinking (output)"] += think * p[3] / 1e6
        for k, v in step[i].items(): cost[f"{k} (output)"] += out * v / tot * p[3] / 1e6
        for k, t in written[j].items(): cost[k] += t * (p[1] + (n - 1 - j) * p[2]) / 1e6; info["tok " + k] += t; again += t * (n - 1 - j) * p[2] / 1e6
    read = sum(u.get("cache_read_input_tokens") or 0 for _, u in order) * p[2] / 1e6; cost["start: Claude Code's own prompt and tools"] += read - again
    info["steps"] = n; return cost, info
if __name__ == "__main__":
    rnd, arm = sys.argv[1:3]; opt = sys.argv[sys.argv.index("--tasks") + 1].split(",") if "--tasks" in sys.argv else None; total = defaultdict(float); infos = defaultdict(float); bill = 0
    for r in map(json.loads, open(here / "results" / f"{rnd}.jsonl")):
        if r["arm"] != arm or opt and r["task"].split("_")[0] not in opt: continue
        f = next(here.glob(f"*/{r['task']}.py")); repo = getattr(load(f), "REPO", None) or re.search(r'project\(root, "(\w+)"', f.read_text()).group(1)
        c, i = account(LOGS / rnd / f"{r['task']}.{arm}.{r['rep']}.full.jsonl", repo, r["model"]); bill += r["cost"]; s = sum(c.values())
        print(f"{r['task']:<20} bill ${r['cost']:.4f} explained ${s:.4f} steps {i['steps']:.0f} calls {i['calls']:.0f} failed edits {i['failed edits']:.0f} (${i['failed edit cost']:.4f}) re-read ${c['repeated reads of the same lines'] + c['re-reading lines it wrote itself']:.4f} start {i['shared start read']:.0f}+{sum(v for k, v in i.items() if k.startswith('tok start')):.0f}")
        for k, v in c.items(): total[k] += v
        for k, v in i.items(): infos[k] += v
    s = sum(total.values()); print(f"\nbill ${bill:.4f}, explained ${s:.4f}\n\n| Cause | Tokens written | Cost | Share = most it could save |\n|---|---|---|---|")
    for k, v in sorted(total.items(), key=lambda x: -x[1]): print(f"| {k} | {infos.get('tok ' + k, 0):,.0f} | ${v:.4f} | {v / s * 100:.1f}% |")
    print(f"\nfailed edits: {infos['failed edits']:.0f}, about ${infos['failed edit cost']:.4f} ({infos['failed edit cost'] / s * 100:.1f}%), already counted under edits")
