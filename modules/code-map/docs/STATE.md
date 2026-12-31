# State

**Now:** round 5, the confirming round (40 Haiku runs, module frozen). Pass rule: end of ITERATIONS.md, fixed before the runs.
**Next:** judge round 5 by that rule. Pass: run the 4 locked tasks once on Sonnet. No pass: stop. Then write docs/RESULT.md.
**Best result so far:** round 4, hint and new map: -16% (90% range -27% to -4%) on medium and large projects, not confirmed.
**Pull request:** #5, draft. Exam tasks not opened to any run.
**Do not change `src/`, `dist/` or `hooks/` until round 5 is judged.**

## Continue in a new chat
```
cd modules/code-map && ./scripts/fetch-sources.sh && npm ci --ignore-scripts && npm run build && npm test
export EVAL_WORK=/some/large/folder && node eval/run.mjs setup && node eval/run.mjs verify dev
# Continue round 5: finished runs are not repeated. Raw rows are in eval/work/r5.jsonl (not in git) until it ends.
node eval/run.mjs run r5 --arms plain:3,codemap:3 --jobs 4 --max 10 --skip find-hono.plain.3,find-hono.codemap.3,find-outline.plain.3,find-outline.codemap.3,rename-hono.plain.3,rename-hono.codemap.3,small-pyjwt.plain.3,small-pyjwt.codemap.3
node eval/report.mjs r5
```

## Open problems
- Claude may still run its own grep after the map has answered.
- The limit of 60 files for "small project" is a guess.
- The locked `callers-django` check was faulty. The report uses the corrected one; `report.mjs --locked` shows the first.
- Our tests use the user's Claude plan limit. If it is reached the runner stops; run the same command later.
