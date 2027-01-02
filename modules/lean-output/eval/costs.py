"""Where does the money go? Splits the cost of recorded runs. Usage: python3 costs.py r1 [arm]"""
import json, re, sys
from collections import Counter, defaultdict
from pathlib import Path
here = Path(__file__).resolve().parent; rnd = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else None
for arm in ([only] if only else ["plain", "lean", "ponytail", "rules"]):
    tot, res_chars, big, n = Counter(), Counter(), [], 0
    for f in sorted((here / "runs" / rnd).glob(f"*.{arm}.*.jsonl")):
        n += 1; name = {}; seen = set(); first = True
        for l in open(f):
            d = json.loads(l)
            if d["type"] == "assistant":
                u = d["message"]["usage"]
                if d["message"]["id"] not in seen and first: tot["first cache write"] += u["cache_creation_input_tokens"]; tot["first cache read"] += u["cache_read_input_tokens"]; first = False
                seen.add(d["message"]["id"])
                for c in d["message"]["content"]:
                    if c["type"] == "tool_use":
                        name[c["id"]] = (c["name"], json.dumps(c["input"])); tot["chars in tool calls"] += len(json.dumps(c["input"]))
                        if c["name"] == "Bash": tot["chars in Bash commands"] += len(c["input"].get("command", "")); tot["chars in Bash descriptions"] += len(c["input"].get("description", ""))
                    if c["type"] == "text": tot["chars of text"] += len(c["text"])
            if d["type"] == "user" and isinstance(d["message"]["content"], list):
                for c in d["message"]["content"]:
                    if c.get("type") == "tool_result":
                        s = c["content"] if isinstance(c["content"], str) else "".join(x.get("text", "") for x in c["content"]); t, i = name[c["tool_use_id"]]
                        res_chars[t] += len(s); big.append((len(s), f.stem, i[:150]))
            if d["type"] == "result":
                u = d["usage"]; tot["requests"] += len(seen); tot["output"] += u["output_tokens"]; tot["thinking"] += u["output_tokens_details"]["thinking_tokens"]; tot["cache write"] += u["cache_creation_input_tokens"]; tot["cache read"] += u["cache_read_input_tokens"]; tot["final reply chars"] += len(d.get("result", ""))
    if not n: continue
    print(f"\n== {arm}, mean of {n} runs"); print({k: round(v / n) for k, v in tot.items()}); print("tool result chars per run:", {k: round(v / n) for k, v in res_chars.items()})
    for b in sorted(big, reverse=True)[:14]: print("  ", *b)
