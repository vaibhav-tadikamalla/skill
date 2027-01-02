"""Development rounds: cost, tokens, passes, added test lines, hook actions and retries per side. python3 dev/summary.py f1 [f2]
A run stopped by the time limit has no final cost: its cache tokens come from the stream, its output is the mean of the finished runs of that task (marked ~)."""
import collections, json, random, re, sys
from pathlib import Path
from cost import P, usage
here = Path(__file__).resolve().parent.parent; rows = []
for rnd in sys.argv[1:]:
    f = next(p for p in (here / f"results/{rnd}.jsonl", here / f"progress/{rnd}.jsonl") if p.exists()); rows += map(json.loads, open(f))
mean = lambda x: sum(x) / len(x) if x else 0
for r in rows:
    f = here / "runs" / r["round"] / f"{r['task']}.{r['arm']}.{r['rep']}.jsonl"; r["cut"] = r["cost"] is None
    if r["cut"]:
        u, _ = usage(f); u[3] = mean([x["out"] for x in rows if x["task"] == r["task"] and x["out"]]) or mean([x["out"] for x in rows if x["out"]])
        r["inp"], r["cache_write"], r["cache_read"], r["out"] = u; r["cost"] = sum(a * b for a, b in zip(u, P[r["model"]])) / 1e6
    diff = f.with_suffix(".patch").read_text(errors="replace") if f.with_suffix(".patch").exists() else ""; r["test_lines"] = r["src_lines"] = 0; name = ""
    for l in diff.splitlines():
        if l.startswith("+++ "): name = l
        elif l.startswith("+"): r["test_lines" if re.search(r"b/tests?/", name) else "src_lines"] += 1
    r["acted"] = r["retries"] = 0; asked, files = None, set()
    for l in f.read_text().splitlines():
        try: e = json.loads(l)
        except ValueError: continue
        if e.get("type") not in ("assistant", "user") or not isinstance(e["message"]["content"], list): continue
        for x in e["message"]["content"]:
            if x["type"] == "tool_use":
                i = x["input"]; r["retries"] += bool(asked and i.get("command") == asked or i.get("file_path") in files and x["name"] == "Read"); last = i; asked = None
            if x["type"] == "tool_result" and "Not run: it prints" in str(x["content"]): r["acted"] += 1; asked = last.get("command")
            if "Only lines 1-150 of" in json.dumps(x) and x["type"] != "tool_use": r["acted"] += 1; files.add(last.get("file_path"))
S = collections.defaultdict(lambda: collections.defaultdict(list))
for r in rows: S[r["arm"]][r["task"]].append(r)
print(f"{'side':<13}runs pass  cut   cost  input cache-write cache-read output  reply tests  src acted retries")
for a, T in S.items():
    R = [r for t in T.values() for r in t]; m = lambda k: mean([r[k] or 0 for r in R])
    print(f"{a:<13}{len(R):>4}{sum(r['ok'] for r in R):>5}{sum(r['cut'] for r in R):>5} {m('cost'):.4f}{m('inp'):>7.0f}{m('cache_write'):>12.0f}{m('cache_read'):>11.0f}{m('out'):>7.0f}{m('reply_chars'):>7.0f}{m('test_lines'):>6.0f}{m('src_lines'):>5.0f}{sum(r['acted'] for r in R):>6}{sum(r['retries'] for r in R):>8}")
print("\ncost per task, cents"); tasks = sorted({r["task"] for r in rows})
for t in tasks: print(f"{t:<24}" + "  ".join(f"{a} {' '.join(('~' if r['cut'] else '') + format(r['cost'] * 100, '.1f') + ('' if r['ok'] else 'F') for r in S[a][t])}" for a in S))
random.seed(1); A = list(S)
for a in A:
    for b in A:
        T = [t for t in tasks if S[a][t] and S[b][t]]
        if a >= b or not T: continue
        d = lambda p: sum(mean(p([r["cost"] for r in S[a][t]])) for t in T) / sum(mean(p([r["cost"] for r in S[b][t]])) for t in T) - 1
        v = sorted(d(lambda x: random.choices(x, k=len(x))) for _ in range(2000)); print(f"{a} against {b}: {d(list):+.1%} [{v[100]:+.1%}, {v[-101]:+.1%}]")
