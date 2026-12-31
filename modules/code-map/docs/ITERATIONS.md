# Iterations

Costs are for whole tasks. "Corrected" means with `check-fixed.mjs`, because the locked `callers-django` check wrongly
fails a correct solution that also adds a test for the old call style. The locked check is unchanged.

| Round | Change | Why | Result | Decision | Lesson |
|---|---|---|---|---|---|
| 1 | First version: prompt hook, definitions index, live grep for uses. 40 runs, Haiku: plain 2, codemap 2, codegraph 1 per task | Starting point | see below | baseline | Claude searches again when the list may be incomplete |

## Round 1 detail
- Medium and large: codemap 12/14 passed, plain 11/14. Cost per finished task -17%.
- Small project: codemap printed nothing and its first request was identical to plain (6,464 new, 11,745 re-read
  tokens), yet cost came out 29% higher. That gap is luck, so gaps of this size prove nothing with 2 repeats.
- The first error range was too narrow for 2 repeats. A second one, pooled over all repeats, was added. A gain now
  counts only when both ranges agree. This makes a win harder, not easier.
- codegraph had one run per task, and the first of them paid for a cold prompt cache. Its numbers are rough.
- `callers-django` failed for every arm because of the check, not the work: all runs added a correct extra test.
