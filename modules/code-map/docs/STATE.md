# State

**Done.** Verdict KEEP, for large projects. See `RESULT.md` (numbers) and `JOIN.md` (how to join it with the other modules).
**Shipped:** the version of commit `07bbccb`, silent below 400 source files. Exam: -25% cost against plain, 10/10 passed, not slower.
**Last round (2 January 2027):** the new version lost the exam (16% dearer than the shipped one) and was taken out. Its code: commit `b0ccca3`.
**Next:** nothing in this module. The joining chat measures the five modules together.
**Pull request:** #5, draft.
**Tag:** GitHub refused the tag `code-map-v1` from this session twice. Commit `07bbccb` is the same thing. To set it on a computer:
`git tag code-map-v1 07bbccb && git push origin code-map-v1`

## Check it again
```
cd modules/code-map && npm ci --ignore-scripts && npm run build && npm test
node eval/safety.mjs                  # safety, no model, about 30 seconds
node eval/tokens.mjs final             # the last exam
node eval/report.mjs r5               # the numbers; --locked shows the first, faulty check
```
To run tasks again: `./scripts/fetch-sources.sh`, set `EVAL_WORK` to a large folder, `node eval/run.mjs setup`.

## Open problems
- The same code is sent again when a chat asks about it again. A fix exists but is not shipped.
- In a fresh clone of more than 300 files the map can be silent for about 2 seconds. A fix exists but is not shipped.
- Projects between 26 and 430 source files were never measured.
- A damaged index file keeps the map silent until the file is deleted.
