"""Prints what Claude did in recorded runs. Usage: python3 trace.py runs/r2/d5*.lean.1.jsonl"""
import json, sys
for f in sys.argv[1:]:
    print("=====", f.split("/")[-1]); last = None; k = 0
    for l in open(f):
        d = json.loads(l)
        if d["type"] == "assistant":
            if d["message"]["id"] != last: last = d["message"]["id"]; k += 1; print(f"-- response {k}")
            for c in d["message"]["content"]:
                if c["type"] == "thinking": print("  think", len(c["thinking"]))
                elif c["type"] == "text": print("  text", len(c["text"]), c["text"][:160].replace("\n", " "))
                else: print("  ", c["name"], len(json.dumps(c["input"])), str(c["input"].get("command") or c["input"].get("file_path"))[:420].replace("\n", " ⏎ "))
        elif d["type"] == "user" and isinstance(d["message"]["content"], list):
            for c in d["message"]["content"]:
                if c.get("type") == "tool_result": s = c["content"] if isinstance(c["content"], str) else "".join(x.get("text", "") for x in c["content"]); print("      <-", len(s))
        elif d["type"] == "result": print("  output", d["usage"]["output_tokens"], "thinking", d["usage"]["output_tokens_details"]["thinking_tokens"], "cost", round(d["total_cost_usd"], 5))
