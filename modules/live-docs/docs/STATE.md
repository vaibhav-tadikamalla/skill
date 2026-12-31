# State

**Done:** sources compared (COMPARISON.md), design (DESIGN.md), target, tasks and checks frozen (eval/README.md),
first working plugin with 7 proven notes, 15 tests. Smoke run confirmed in a real Claude Code log that the note reaches Claude.

**Now:** round 1, 32 runs on Haiku (8 tasks x plain, module x 2).

**Best result so far:** none measured yet.

**Open problems**
- Pushing to GitHub is refused (403): the Claude GitHub App is not installed on this repository. Work exists only as local commits until fixed.
- The best single tool of the five has not been measured yet.
- Libraries without a note get no help.

**Continue with**
```
cd modules/live-docs && ./scripts/fetch-sources.sh && npm install && npm test
node eval/run.mjs run --round r1 --arms plain,module --reps 2 --jobs 4
node eval/run.mjs report --round r1
```
