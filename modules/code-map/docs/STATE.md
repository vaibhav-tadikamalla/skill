# State

**Now:** round 3 (40 Haiku runs: hint 2, both 2, plain 1 per dev task). Question: does the map add anything to the hint?
**Next:** read round 3. If `both` does not clearly beat `hint`, drop the prompt-time map (see the plan in ITERATIONS.md).
**Best result so far:** round 2, `hint` (fixed text, no map): same-task cost -23% (90% range -38% to -4%) on medium and
large projects, one run per task only. The map alone: -8%, no clear difference. Target not yet proven.
Exam tasks not opened to any run.

## Continue in a new chat
```
cd modules/code-map && ./scripts/fetch-sources.sh && npm ci --ignore-scripts && npm run build && npm test
export EVAL_WORK=/some/large/folder && node eval/run.mjs setup && node eval/run.mjs verify dev
node eval/report.mjs r3 && node eval/report.mjs --fixed r3
# if round 3 is incomplete (fewer than 40 rows in eval/results/r3.jsonl), this runs only the missing ones:
node eval/run.mjs run r3 --arms hint:2,both:2,plain:1 --jobs 4
```

## Open problems
- Pushing to GitHub is refused (403). The user must connect GitHub and install the Claude GitHub App on this repo.
  So `main`, this branch and the draft pull request do not exist on GitHub yet.
- Claude may still run its own grep after the map has answered.
- The limit of 60 files for "small project" is a guess.
- The locked `callers-django` check is faulty. Report both results (`report.mjs` and `report.mjs --fixed`).
- Our tests use the user's Claude plan limit. If it is reached the runner stops; run the same command later.
