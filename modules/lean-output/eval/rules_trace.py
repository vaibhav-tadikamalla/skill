"""Which habits differ between the sides? Counts from the raw streams. python3 rules_trace.py w2"""
import collections, json, re, sys
from pathlib import Path
here = Path(__file__).resolve().parent; rnd = sys.argv[1]; S = collections.defaultdict(lambda: collections.defaultdict(list))
TEST = re.compile(r"pytest|node --test|npm (run )?test|npm run check|eslint|prettier")
for f in sorted((here / "runs" / rnd).glob("*.jsonl")):
    task, arm, rep, _ = f.name.split("."); calls, text, final, thinking, seen = [], 0, 0, 0, set(); results = {}; ids = set()
    for e in map(json.loads, f.read_text().splitlines()):
        if e.get("type") == "assistant":
            ids.add(e["message"]["id"])
            for c in e["message"]["content"]:
                if c["type"] == "tool_use": calls.append(c)
                if c["type"] == "text": text += len(c["text"])
        if e.get("type") == "user" and isinstance(e["message"]["content"], list):
            for c in e["message"]["content"]:
                if c.get("type") == "tool_result": results[c["tool_use_id"]] = str(c["content"])
        if e.get("type") == "result": final = len(e.get("result", ""))
    if not final or "limit" in str(e.get("result", ""))[:40]: continue
    s = S[arm]; cmd = [json.dumps(c["input"]) for c in calls]
    edits = [i for i, c in enumerate(calls) if c["name"] in ("Edit", "Write") or re.search(r"<<|sed -i|\.write\(", cmd[i])]; first = edits[0] if edits else len(calls)
    s["requests"].append(len(ids)); s["calls before first edit"].append(first); s["calls from first edit on"].append(len(calls) - first)
    s["edit and test in one call"].append(any(TEST.search(cmd[i]) for i in edits))
    s["calls with test or lint"].append(sum(bool(TEST.search(c)) for c in cmd)); s["tried stress tests (r2)"].append(task.startswith("r2") and any("stress" in c or '-m \\"\\"' in c for c in cmd))
    s["tool output, chars"].append(sum(map(len, results.values()))); s["outputs over 60 lines"].append(sum(r.count("\\n") + r.count("\n") > 60 for r in results.values()))
    s["tool input, chars"].append(sum(map(len, cmd))); s["text between calls, chars"].append(text - final); s["final reply, chars"].append(final)
arms = list(S); print(f"{'mean per run':<30}" + "".join(f"{a:>11}" for a in arms))
for k in S[arms[0]]: print(f"{k:<30}" + "".join(f"{sum(S[a][k])/len(S[a][k]):>11.1f}" for a in arms))
