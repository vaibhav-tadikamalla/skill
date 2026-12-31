# State

**Now:** first working version done (prompt hook + definition index). Eval built. Round 1 is next.
**Best result so far:** none measured.

## Continue in a new chat
```
cd modules/code-map && ./scripts/fetch-sources.sh && npm ci --ignore-scripts && npm run build && npm test
export EVAL_WORK=/some/large/folder && node eval/run.mjs setup && node eval/run.mjs verify dev
node eval/run.mjs run r1 --arms plain,codemap --reps 2 && node eval/report.mjs r1
```

## Open problems
- Pushing to GitHub was refused (403): the Claude GitHub App has no access to this repo.
- Claude may still run its own grep after the map has answered.
- The limit of 60 files for "small project" is a guess.
