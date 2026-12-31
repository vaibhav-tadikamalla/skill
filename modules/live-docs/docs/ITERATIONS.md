# Iterations

| Round | Change | Why | Result | Kept? | Lesson |
|---|---|---|---|---|---|
| 1 | First version: PostToolUse check of the code just written, 7 proven notes | Design B | **No gain.** Changed libraries: plain 12/12, live-docs 12/12. Stable: 4/4 and 4/4. Cost over all tasks +2.1%, 16 runs a side, could be noise. Notes fired in 6 of the 10 affected runs, 0 of 6 others | Undecided | Plain Haiku passes everything, so this setup cannot show a gain. The prompts name the tricky case, Claude tests it, sees the wrong result and repairs it alone |
| side check | Same frozen tasks, shell switched off, **plain only** (5 runs, exploratory, not counted) | Is Claude's own testing what saves it? | Plain 2/5 passed, against 10/10 with the shell on the same tasks. Failures: polars, js-yaml, duckdb | - | Outdated knowledge does hurt when Claude cannot run the code. live-docs was **not tested** in this condition. duckdb failed too and has no note: "the error message tells the fix" is false when nothing is run |
