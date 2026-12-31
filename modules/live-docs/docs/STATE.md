# State

**Done:** sources compared (COMPARISON.md), design (DESIGN.md), target, tasks and checks frozen (eval/README.md),
first working plugin with 7 proven notes, 15 tests. Smoke run confirmed in a real Claude Code log that the note reaches Claude.

**Now:** round 1 is finished. Waiting for the owner's decision on the test condition (below).

**Best result so far:** no gain. Round 1 on Haiku: plain 16/16, live-docs 16/16, cost +2.1% (could be noise).
Side check without a shell, 5 runs, plain only: 2/5.

**Decision needed:** plain Claude Code passes 100% of the development tasks, so the frozen target (+10 points) cannot be reached by any design in this setup.
Proposal: keep tasks, checks and target unchanged, and add a second reported condition, "Claude cannot run code" (`--noshell`).
Always report both. Next batch would be 32 runs: 8 tasks x plain, module x 2.

**Open problems**
- Pushing to GitHub is refused (403): the Claude GitHub App is not installed on this repository. Work exists only as local commits until fixed.
- The best single tool of the five is not measured yet. neuledge/context 2.0.6 runs locally, and doc packages for polars, pandas, js-yaml and commander were built in a temporary folder (must be rebuilt). `eval/context-mcp.json` is not written yet.
- duckdb 2 has no note. If the no-shell condition is accepted, the rule "skip loud changes" must change.
- Prompts of the frozen tasks name the tricky case. Real users often do not.
- Libraries without a note get no help.

**Continue with**
```
cd modules/live-docs && ./scripts/fetch-sources.sh && npm install && npm test
node eval/run.mjs report --round r1
node eval/run.mjs run --round r2-noshell --arms plain,module --reps 2 --jobs 4 --noshell   # after the decision
```
