# State

**Now:** round 2 is being completed. A plan usage limit stopped 23 of 40 runs and one lost its output; those 24 rows are in
`eval/results/r2-stopped.jsonl` and do not count. 21 are run again, so 40 did real work.
**Next:** read round 2, add its row to ITERATIONS.md, choose one change for round 3.
**Best result so far:** round 1, medium and large projects: -17% cost per finished task, but "no clear difference"
(the same-task range is -17% to -1%, two repeats only). Target (-20%) not met. Exam tasks not opened to any run.

## Continue in a new chat
```
cd modules/code-map && ./scripts/fetch-sources.sh && npm ci --ignore-scripts && npm run build && npm test
export EVAL_WORK=/some/large/folder && node eval/run.mjs setup && node eval/run.mjs verify dev
node eval/report.mjs r2 && node eval/report.mjs --fixed r2
# if round 2 is incomplete (fewer than 37 rows in eval/results/r2.jsonl):
node eval/run.mjs run r2 --arms plain:2,codemap:2,hint:1 --jobs 4 --skip find-hono.plain.2,find-hono.codemap.2,small-pyjwt.hint.1
```

## Open problems
- Pushing to GitHub is refused (403). The user must connect GitHub and install the Claude GitHub App on this repo.
  So `main`, this branch and the draft pull request do not exist on GitHub yet.
- Claude may still run its own grep after the map has answered.
- The limit of 60 files for "small project" is a guess.
- The locked `callers-django` check is faulty. Report both results (`report.mjs` and `report.mjs --fixed`).
- Django's parallel test runner can hang in this container (a worker dies, the parent waits). It makes a run slow and
  can fail it by chance, in any arm. Seen once in round 2 (`rename-django`).
