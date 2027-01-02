"""How often would the guard act on recorded runs, and on what? python3 dev/guard_dry.py w2  (no model; counts printed lines instead of file sizes)"""
import collections, json, sys
from pathlib import Path
T = collections.defaultdict(list)
for p in (Path(__file__).parent.parent / "runs" / sys.argv[1]).glob("*.jsonl"):
    uses, n = {}, 0
    for e in map(json.loads, open(p)):
        if e.get("type") not in ("assistant", "user") or not isinstance(e["message"]["content"], list): continue
        for x in e["message"]["content"]:
            if x["type"] == "tool_use": uses[x["id"]] = x
            if x["type"] == "tool_result":
                u = uses[x["tool_use_id"]]; c = u["input"].get("command", "")
                big = str(x["content"]).count("\n") > 300 or (isinstance(x["content"], str) and "persisted-output" in x["content"])
                n += big and (u["name"] == "Read" or not any(s in c for s in "<>") and ("cat " in c or "sed -n" in c))
    T[p.name.split(".")[1]].append(n)
for a, v in T.items(): print(a, "per run", sum(v) / len(v), v)
