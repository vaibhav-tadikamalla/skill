# State

**Done.** Verdict KEEP, for large projects. See `RESULT.md` (numbers) and `JOIN.md` (how to join it with the other modules).
**Next:** nothing in this module. The joining chat measures the five modules together.
**Best result:** round 5, frozen module: -20% cost per finished task (90% range -27% to -13%), medium and large projects.
**Pull request:** #5, draft.

## Check it again
```
cd modules/code-map && npm ci --ignore-scripts && npm run build && npm test
node eval/safety.mjs                  # safety, no model, about 30 seconds
node eval/report.mjs r5               # the numbers; --locked shows the first, faulty check
```
To run tasks again: `./scripts/fetch-sources.sh`, set `EVAL_WORK` to a large folder, `node eval/run.mjs setup`.

## Open problems
- Claude reruns long tests more often in one task. Cause unknown. See "Clock time" in RESULT.md.
- Projects between 26 and 430 source files were never measured.
- A damaged index file keeps the map silent until the file is deleted.
