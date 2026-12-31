# Iterations

Costs are for whole tasks. "Corrected" means with `check-fixed.mjs`, because the locked `callers-django` check wrongly
fails a correct solution that also adds a test for the old call style. The locked check is unchanged.

| Round | Change | Why | Result | Decision | Lesson |
|---|---|---|---|---|---|
| 1 | First version: prompt hook, definitions index, live grep for uses. 40 runs, Haiku: plain 2, codemap 2, codegraph 1 per task | Starting point | see below | baseline | Claude searches again when the list may be incomplete |
| 2 | Fuller answers: every use line is shown and the answer says the list is complete. Also tested approach A, a fixed text with no map. Haiku: plain 2, codemap 2, hint 1 per task | In round 1 Claude searched again after the map had answered | see below | map not proven; round 3 tests it against the hint | Steps cost more than searching. Knowing every caller does not help if each is edited alone |
| 3 | Hint and map together, against each alone. Haiku: hint 2, both 2, plain 1 per task | Round 2 suggested the hint alone is enough | see below | map kept, no proven gain over plain | A one-run result can vanish: the hint went from -23% to +4% |
| 4 | Approach D: the map returns the code itself, not only places | Reading steps remained; 49 of 49 edits to files not opened before worked, so the code need not be read first | running | | |

## Round 1 detail
- Medium and large: codemap 12/14 passed, plain 11/14. Cost per finished task -17%.
- Small project: codemap printed nothing and its first request was identical to plain (6,464 new, 11,745 re-read
  tokens), yet cost came out 29% higher. That gap is luck, so gaps of this size prove nothing with 2 repeats.
- The first error range was too narrow for 2 repeats. A second one, pooled over all repeats, was added. A gain now
  counts only when both ranges agree. This makes a win harder, not easier.
- codegraph had one run per task, and the first of them paid for a cold prompt cache. Its numbers are rough.
- `callers-django` failed for every arm because of the check, not the work: all runs added a correct extra test.

## Round 2 detail
Medium and large projects, corrected checks (locked checks in brackets):

| Arm | Passed | Cost per finished task | Against plain | Same-task cost, 90% range |
|---|---|---|---|---|
| plain | 13/13 (12/13) | $0.0075 | | |
| codemap | 13/13 (12/13) | $0.0069 | -8% (-8%) | -8%, -23% to +11%: no clear difference |
| hint | 7/7 (7/7) | $0.0055 | -27% (-32%) | -23%, -38% to -4% |

- Fuller answers did not show a gain. In `callers-django` Claude ran the same grep again right after the map's complete list,
  then edited 13 files one by one: 32 turns. With the hint it wrote one script: 12 turns.
- The hint has only one run per task, and it was written after reading round 1 runs of these same tasks. So it may fit
  them too well. The locked exam tasks are the fair test of that.
- The hint was not measured on the small project. That is needed before any claim.
- The runs were made in two sittings. 24 rows were set aside (`r2-stopped.jsonl`): 23 hit the plan's usage limit and one
  lost its output because the runner was blocked by a slow check. 21 were run again. Not run: `find-hono` second repeat for plain and
  codemap, and `small-pyjwt` hint, dropped before their results were known to stay within 40 working runs.

## Round 3 plan (written before the runs)
hint 2, both 2 (hint and map), plain 1 per task = 40 Haiku runs.
- If `both` is not clearly cheaper than `hint`, the map is not worth its code, and the prompt-time map is dropped.
- `hint` must also cost no more on the small project.

## Round 3 detail
Medium and large projects, same-task cost, 90% range, compared inside this round only:

| Comparison | Difference | Range |
|---|---|---|
| hint against plain | +4% | -10% to +19%: no clear difference |
| hint and map against plain | -9% | -21% to +5%: no clear difference |
| hint and map against hint | -12% | -22% to -2% |

- Passed: plain 7/7, hint 14/14, both 13/14 on the locked checks (14/14 corrected).
- Small project: hint -10%, both -12%, both inside the noise. No sign of extra cost.
- The gain of the hint in round 2 did not repeat. It was one run per task, mostly luck.
- By the plan written before the runs, the map stays: with it, the hint is clearly cheaper than without it.
- Pooling rounds 2 and 3 gives -17% (-27% to -5%) for both against plain, but most of those plain runs come from
  another round with slightly different settings, so this is not claimed.
- Three rounds have now passed with no proven gain over plain, so the approach changes (D in DESIGN.md).

## Round 4 plan (written before the runs)
both 2 (hint and the new map), plain 2, codemap 1 (the new map alone) per task = 40 Haiku runs.
- Gain only if both ranges of `both` against `plain`, inside this round, are below zero.
- If `codemap` alone does as well as `both`, the hint is removed.
