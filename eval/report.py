"""python3 report.py ROUND [--base plain] : every side, every task, every failure, with ranges. No model."""
import json, random, sys
from pathlib import Path
here = Path(__file__).resolve().parent
def load(name): f = here / "results" / name; return [json.loads(l) for l in open(f)] if f.exists() else []
def group(rows):
    g = {}
    for r in rows: g.setdefault(r["arm"], {}).setdefault(r["task"], []).append(r)
    return g
def saving(a, b, key="cost", n=20000, seed=1):
    """How much cheaper a is than b: value and 95% range, tasks drawn again, runs drawn inside each task."""
    tasks = sorted(set(a) & set(b)); rnd = random.Random(seed); tot = lambda g: sum(sum(r[key] for r in g[t]) / len(g[t]) for t in tasks)
    out = []
    for _ in range(n):
        x = y = 0
        for t in rnd.choices(tasks, k=len(tasks)):
            x += sum(r[key] for r in rnd.choices(a[t], k=len(a[t]))) / len(a[t]); y += sum(r[key] for r in rnd.choices(b[t], k=len(b[t]))) / len(b[t])
        out.append(1 - x / y)
    out.sort(); return 1 - tot(a) / tot(b), out[int(n * .025)], out[int(n * .975)]
word = lambda x: f"{abs(x)*100:.1f}% {'cheaper' if x >= 0 else 'dearer'}"
pct = lambda s: f"{word(s[0])} (range: {word(s[1])} to {word(s[2])})"
def table(rows, qual):
    g = group(rows); q = group(qual); tasks = sorted({r["task"] for r in rows}); arms = [a for a in ("plain", "lean", "thrifty", "rivals", "thrifty2") if a in g] + [a for a in g if a not in ("plain", "lean", "thrifty", "rivals", "thrifty2")]
    print("| Side | Finished | Cost | Input new | Cache written | Cache read | Output | Time per run | Steps | Bugs caught | Test lines |\n|---|---|---|---|---|---|---|---|---|---|---|")
    for a in arms:
        rs = [r for t in g[a].values() for r in t]; s = lambda k: sum(r[k] for r in rs); qs = [r for t in q.get(a, {}).values() for r in t]
        print(f"| {a} | {sum(r['ok'] for r in rs)}/{len(rs)} | ${s('cost'):.3f} | {s('inp'):,} | {s('cache_write'):,} | {s('cache_read'):,} | {s('out'):,} | {s('api_secs')/len(rs):.0f} s | {s('turns')/len(rs):.1f} | " + (f"{sum(r.get('caught', 0) for r in qs)}/{sum(r.get('of', 0) for r in qs)} | {sum(r['test_lines'] for r in qs)/len(qs):.0f} |" if qs else "- | - |"))
    print("\n| Task | " + " | ".join(arms) + " |\n|---|" + "---|" * len(arms))
    for t in tasks: print(f"| {t} | " + " | ".join(", ".join(("" if r["ok"] else "**failed** ") + f"${r['cost']:.3f}" for r in sorted(g[a].get(t, []), key=lambda r: r["rep"])) for a in arms) + " |")
    print()
    for a in arms:
        for t in tasks:
            for r in g[a].get(t, []):
                if not r["ok"]: print(f"- failed: {t}, {a}, run {r['rep']}: {' '.join(r['why'].split())[-220:]}")
    return g
if __name__ == "__main__":
    rows = load(f"{sys.argv[1]}.jsonl"); qual = load(f"{sys.argv[1]}.quality.jsonl"); base = sys.argv[3] if len(sys.argv) > 3 else None
    g = table(rows, qual); print()
    arms = list(g)
    for a in arms:
        for b in arms:
            if a < b and (not base or base in (a, b)):
                x, y = (b, a) if b in ("thrifty",) or a == "plain" else (a, b); print(f"{x} against {y}: {pct(saving(g[x], g[y]))}")
