# State

**Done:** sources compared (COMPARISON.md), design (DESIGN.md), first working plugin with 7 proven notes and 15 tests, round 1 (no gain).

**Decision (owner):** main test = 10 new tasks in `eval/main/` that never name the tricky case. The no-shell result is a side note only.

**Now:** round 2: Haiku, plain and live-docs, 10 tasks x 2 = 40 runs, in batches of 10. The same command continues after a stop.

**Best result so far:** no gain. Round 1 on Haiku: plain 16/16, live-docs 16/16, cost +2.1% (could be noise).

**After the round (rule in eval/README.md):** plain 90% or more on changed: stop, OPTIONAL or DROP. Gain of 10 points or more: Sonnet, at most 40 runs.
Otherwise one change and a last round of 40. Then write docs/RESULT.md.

**Open problems**
- neuledge/context, the best single source, was run by hand but not measured against live-docs.
- duckdb 2 has no note. Libraries without a note get no help.

**Continue with**
```
cd modules/live-docs && ./scripts/fetch-sources.sh && npm install && npm test
node eval/run.mjs run --round r2 --set main --arms plain,module --reps 2 --jobs 4 --seed 2 --batch 10   # repeat until complete
node eval/run.mjs report --round r2
```
