"""Compares arms from results/<round>.jsonl (several rounds may be given). Usage: python3 report.py r1 [r2 ...] [--model haiku] [--base plain]"""
import json, random, sys
from collections import defaultdict
from pathlib import Path
here = Path(__file__).resolve().parent; args = sys.argv[1:]; model = None
if "--model" in args: i = args.index("--model"); model = args[i + 1]; del args[i:i + 2]
base_arm = "plain"
if "--base" in args: i = args.index("--base"); base_arm = args[i + 1]; del args[i:i + 2]
def rows_of(a):  # "r1:plain" takes one arm of a round, so baselines can be pooled
    name, _, arm = a.partition(":")
    return [r for r in map(json.loads, open(here / "results" / f"{name}.jsonl")) if not arm or r["arm"] == arm]
rows = [r for a in args for r in rows_of(a)]
rows = [r for r in rows if r["cost"] is not None and (not model or r["model"] == model)]
by = defaultdict(lambda: defaultdict(list))
for r in rows: by[r["arm"]][r["task"]].append(r)
mean = lambda x: sum(x) / len(x)
arms = sorted(by, key=lambda a: a != base_arm); tasks = sorted({r["task"] for r in rows})
print(f"{'arm':<10}{'runs':>5}{'pass':>6}{'cost/finished':>15}{'cost/run':>10}{'turns':>7}{'tools':>7}{'out tok':>9}{'cache wr':>10}{'cache rd':>10}{'secs':>7}{'used':>6}")
for a in arms:
    R = [r for t in by[a].values() for r in t]; ok = sum(r["ok"] for r in R); m = lambda k: mean([r[k] or 0 for r in R])
    print(f"{a:<10}{len(R):>5}{ok:>6}{sum(r['cost'] for r in R)/max(ok,1):>15.5f}{m('cost'):>10.5f}{m('turns'):>7.1f}{m('tools'):>7.1f}{m('out'):>9.0f}{m('cache_write'):>10.0f}{m('cache_read'):>10.0f}{m('secs'):>7.1f}{sum(r['used'] for r in R):>6}")
print("\nmean cost per task (cents)\n" + " " * 22 + "".join(f"{a:>12}" for a in arms))
for t in tasks: print(f"{t:<22}" + "".join(f"{mean([r['cost'] for r in by[a][t]])*100:>8.3f} {sum(r['ok'] for r in by[a][t])}/{len(by[a][t])}" if by[a][t] else f"{'-':>12}" for a in arms))
random.seed(1); base = by.get(base_arm)
for a in arms:
    if a == base_arm or not base: continue
    T = [t for t in tasks if by[a][t] and base[t]]
    diff = lambda pick: sum(mean(pick(by[a][t])) for t in T) / sum(mean(pick(base[t])) for t in T) - 1
    d = diff(lambda R: [r["cost"] for r in R])
    boot = sorted(diff(lambda R: [r["cost"] for r in random.choices(R, k=len(R))]) for _ in range(4000)); lo, hi = boot[200], boot[-201]
    few = min(len(x[t]) for x in (by[a], base) for t in T) < 2
    head = f"\n{a} vs {base_arm}, same tasks: cost {d:+.1%}  cheaper on {sum(mean([r['cost'] for r in by[a][t]]) < mean([r['cost'] for r in base[t]]) for t in T)}/{len(T)} tasks"
    print(head + ("  (only 1 run on some tasks: no interval, treat as a hint)" if few else f"  90% interval [{lo:+.1%}, {hi:+.1%}]  " + ("no clear difference" if lo < 0 < hi else "clear")))
print("\ntokens per run, mean [90% interval]; change against " + base_arm)
keys = {"inp": "input", "cache_write": "cache write", "cache_read": "cache read", "out": "output"}
for k, name in keys.items():
    for a in arms:
        T = [t for t in tasks if by[a][t]]; V = {t: [r[k] or 0 for r in by[a][t]] for t in T}
        v = sorted(mean([mean(random.choices(V[t], k=len(V[t]))) for t in T]) for _ in range(2000)); line = f"{name:<12}{a:<10}{mean([mean(V[t]) for t in T]):>9.0f} [{v[100]:.0f}, {v[-101]:.0f}]"
        if a != base_arm and base and all(base[t] for t in T):
            B = {t: [r[k] or 0 for r in base[t]] for t in T}; d = lambda f: sum(mean(f(V[t])) for t in T) / max(sum(mean(f(B[t])) for t in T), 1) - 1
            w = sorted(d(lambda x: random.choices(x, k=len(x))) for _ in range(2000)); line += f"   {d(list):+.1%} [{w[100]:+.1%}, {w[-101]:+.1%}]"
        print(line)
