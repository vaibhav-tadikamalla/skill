"""python3 chart.py : draws docs/exam.svg from the exam rows. Mean cost of one task, all 8 tasks, Sonnet."""
from report import *
NAMES = {"plain": "Plain Claude Code", "rivals": "Ponytail + CodeGraph", "thrifty": "thrifty, all parts on", "lean": "thrifty, as shipped"}
g = group(load("exam-sonnet.jsonl")); rows = []
for a, name in NAMES.items():
    rs = [r for t in g[a].values() for r in t]; rows.append((a, name, sum(r["cost"] for r in rs) / len(rs), sum(r["ok"] for r in rs), len(rs)))
rows.sort(key=lambda r: -r[2]); W, L, top, step, bar = 720, 176, 74, 46, 22; full = W - L - 150; big = rows[0][2]; H = top + step * len(rows) + 34
o = [f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-labelledby="t d" font-family="system-ui, -apple-system, Segoe UI, sans-serif">
<title id="t">Cost of one task on Sonnet, by side</title><desc id="d">{"; ".join(f"{n}: ${c:.3f} per task, {k} of {m} tasks finished" for _, n, c, k, m in rows)}</desc>
<style>.bg{{fill:#fff}}.a{{fill:#191919}}.b{{fill:#666}}.us{{fill:#257de0}}.other{{fill:#b9b9b9}}.axis{{stroke:#cfcfcf}}@media (prefers-color-scheme:dark){{.bg{{fill:#191919}}.a{{fill:#efefef}}.b{{fill:#9c9c9c}}.us{{fill:#338ced}}.other{{fill:#5c5c5c}}.axis{{stroke:#444}}}}</style>
<rect class="bg" width="{W}" height="{H}" rx="8"/><text class="a" x="20" y="30" font-size="17" font-weight="600">Cost of one task</text><text class="b" x="20" y="50" font-size="13">Sonnet, mean of 8 new tasks with 2 runs each. Shorter is cheaper.</text>''']
for i, (a, n, c, k, m) in enumerate(rows):
    y = top + i * step; w = full * c / big
    o.append(f'<text class="a" x="{L-12}" y="{y+16}" font-size="14" text-anchor="end"{" font-weight=" + chr(34) + "600" + chr(34) if a == "lean" else ""}>{n}</text><path class="{"us" if a == "lean" else "other"}" d="M{L} {y}h{w-4:.1f}a4 4 0 0 1 4 4v{bar-8}a4 4 0 0 1 -4 4h-{w-4:.1f}z"/><text class="a" x="{L+w+8:.1f}" y="{y+16}" font-size="14">${c:.3f}<tspan class="b" font-size="12" dx="8">{k}/{m} finished</tspan></text>')
o.append(f'<line class="axis" x1="{L}" x2="{L}" y1="{top-6}" y2="{top+step*len(rows)-14}"/><text class="b" x="20" y="{H-14}" font-size="12">List price as Claude Code reports it. All numbers: eval/results/exam-sonnet.jsonl</text></svg>')
(here.parent / "docs/exam.svg").write_text("\n".join(o)); print(rows)
