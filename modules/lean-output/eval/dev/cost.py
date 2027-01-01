"""Cost and tokens of a run from its stream, also for a run that was stopped by the time limit. Checked against finished runs.
python3 dev/cost.py ROUND   (Haiku prices solved from runs: write 0.2, read 0.01, output 0.5 per million)"""
import json, sys
from pathlib import Path
P = {"haiku": (.1, .2, .01, .5), "sonnet": (2, 4, .1, 10)}
def usage(f):
    R, res, last = {}, None, 0
    for l in f.read_text().splitlines():
        try: e = json.loads(l)
        except ValueError: continue
        if e.get("type") == "assistant": R[e["message"]["id"]] = e["message"]["usage"]
        if e.get("type") == "result": res = e
    k = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")
    return [sum(u.get(x) or 0 for u in R.values()) for x in k], res
if __name__ == "__main__":
    for f in sorted((Path(__file__).parent.parent / "runs" / sys.argv[1]).glob("*.jsonl")):
        u, res = usage(f); p = P["haiku"]; est = sum(a * b for a, b in zip(u, p)) / 1e6
        ru = res and [res["usage"][x] for x in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")]
        print(f.stem, "stream", u, f"{est:.4f}", "result", ru, res and round(res["total_cost_usd"], 4))
