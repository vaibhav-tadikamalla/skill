# State

**Now:** round 4 (40 Haiku runs: both 2, plain 2, codemap 1 per dev task). It tests approach D: the map gives the code itself.
**Next:** read round 4 with the plan in ITERATIONS.md. Two approaches (C, then D) failing means: stop and say so.
**Best result so far:** nothing proven against plain. Round 3, hint and map together: -9% (90% range -21% to +5%).
Exam tasks not opened to any run.

## Continue in a new chat
```
cd modules/code-map && ./scripts/fetch-sources.sh && npm ci --ignore-scripts && npm run build && npm test
export EVAL_WORK=/some/large/folder && node eval/run.mjs setup && node eval/run.mjs verify dev
node eval/report.mjs r4 && node eval/report.mjs --fixed r4
# if round 4 is incomplete (fewer than 40 rows in eval/results/r4.jsonl), this runs only the missing ones:
node eval/run.mjs run r4 --arms both:2,plain:2,codemap:1 --jobs 4
```

## Open problems
- Pushing to GitHub is refused (403). The user must connect GitHub and install the Claude GitHub App on this repo.
  So `main`, this branch and the draft pull request do not exist on GitHub yet.
- Claude may still run its own grep after the map has answered.
- The limit of 60 files for "small project" is a guess.
- The locked `callers-django` check is faulty. Report both results (`report.mjs` and `report.mjs --fixed`).
- Our tests use the user's Claude plan limit. If it is reached the runner stops; run the same command later.
