"""python3 dev/quality_table.py exam2"""
import collections, json, sys
from pathlib import Path
S = collections.defaultdict(list)
for r in map(json.loads, open(Path(__file__).parent.parent / f"results/{sys.argv[1]}.quality.jsonl")): S[r["run"].split(".")[1]].append(r)
for a, R in S.items():
    Q = [r for r in R if not r["run"].startswith("e5")]; s = lambda k: sum(r.get(k, 0) for r in R); m = lambda k: round(sum(r[k] for r in Q) / len(Q))
    print(f"{a}: check passed {sum(r['ok'] for r in R)}/{len(R)}, faults caught {s('caught')}/{s('of')}, unnamed behaviour {s('probes')}/{s('probes_of')}, own tests that fail on our reference {s('off')}; e1-e4 per run: test lines {m('tests')}, source lines {m('src')}, reply {m('reply')}")
    for r in Q: print("   ", r["run"], r.get("caught"), "missed", r["missed"], "| probes failed", r.get("probes_failed"))
