"""python3 luck.py ROUND A B : does the saving of A against B hang on one or two tasks? Written after 9 exam rows were in, before the rest. No model."""
import sys
from itertools import combinations
from report import *
rnd, x, y = sys.argv[1:4]; g = group(load(f"{rnd}.jsonl")); a, b = g[x], g[y]; tasks = sorted(set(a) & set(b))
mean = lambda s, t: sum(r["cost"] for r in s[t]) / len(s[t]); cut = lambda ts: 1 - sum(mean(a, t) for t in ts) / sum(mean(b, t) for t in ts)
print(f"All tasks: {word(cut(tasks))}"); print("\n| Task | " + x + " | " + y + " | Change | Saving without this task |\n|---|---|---|---|---|")
for t in tasks: print(f"| {t} | ${mean(a, t):.3f} | ${mean(b, t):.3f} | {word(cut([t]))} | {word(cut([u for u in tasks if u != t]))} |")
worst = min(combinations(tasks, 2), key=lambda p: cut([u for u in tasks if u not in p])); print(f"\nWithout the two best tasks ({worst[0]}, {worst[1]}): {word(cut([u for u in tasks if u not in worst]))}")
ratios = sorted(1 - mean(a, t) / mean(b, t) for t in tasks); mid = (ratios[len(ratios) // 2] + ratios[(len(ratios) - 1) // 2]) / 2; wins = sum(r > 0 for r in ratios)
print(f"Middle task: {word(mid)}. {x} is cheaper in {wins} of {len(tasks)} tasks")
n = len(tasks); d = [mean(b, t) - mean(a, t) for t in tasks]; s = sum(d); hits = sum(sum(v if m >> i & 1 else -v for i, v in enumerate(d)) >= s - 1e-12 for m in range(1 << n)); print(f"If both were the same and only luck decided which side is cheaper in each task, a saving this large would come up in {hits} of {1 << n} cases (p = {hits / (1 << n):.3f})")
for name, ts in (("large projects", [t for t in tasks if t[:2] in ("e1", "e2", "e3", "e4")]), ("small projects", [t for t in tasks if t[:2] in ("e5", "e6", "e7", "e8")])):
    if ts: print(f"{name}: {word(cut(ts))}")
rep = lambda s, k: sum(r["cost"] for t in tasks for r in s[t] if r["rep"] == k); print("first runs only: " + word(1 - rep(a, 1) / rep(b, 1)) + (", second runs only: " + word(1 - rep(a, 2) / rep(b, 2)) if rep(b, 2) else ""))
