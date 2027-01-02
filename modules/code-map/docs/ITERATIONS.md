# Iterations

Costs are for whole tasks. "Corrected" means with `check-fixed.mjs`, because the locked `callers-django` check wrongly
fails a correct solution that also adds a test for the old call style. The locked check is unchanged.

| Round | Change | Why | Result | Decision | Lesson |
|---|---|---|---|---|---|
| 1 | First version: prompt hook, definitions index, live grep for uses. 40 runs, Haiku: plain 2, codemap 2, codegraph 1 per task | Starting point | see below | baseline | Claude searches again when the list may be incomplete |
| 2 | Fuller answers: every use line is shown and the answer says the list is complete. Also tested approach A, a fixed text with no map. Haiku: plain 2, codemap 2, hint 1 per task | In round 1 Claude searched again after the map had answered | see below | map not proven; round 3 tests it against the hint | Steps cost more than searching. Knowing every caller does not help if each is edited alone |
| 3 | Hint and map together, against each alone. Haiku: hint 2, both 2, plain 1 per task | Round 2 suggested the hint alone is enough | see below | map kept, no proven gain over plain | A one-run result can vanish: the hint went from -23% to +4% |
| 4 | Approach D: the map returns the code itself, not only places | Reading steps remained; 49 of 49 edits to files not opened before worked, so the code need not be read first | see below | promising, confirm in round 5 | Give the code, not directions to it |
| 5 | None. Frozen module, fresh runs | One good round proves nothing (see the hint in rounds 2 and 3) | see below | **passes the written rule** | The gain held, on large projects |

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

## Round 4 detail
Corrected check, 90% ranges, hint and new map (`both`) against plain Claude in the same round:

| Projects | Passed, plain | Passed, both | Cost per finished task | Same-task cost |
|---|---|---|---|---|
| small (26 files) | 2/2 | 2/2 | +7% (-10% to +26%) | +7% (-23% to +48%) |
| medium (430 files) | 6/6 | 6/6 | +0% (-16% to +18%) | +0% (-18% to +23%) |
| large (2,649 and 3,054 files) | 8/8 | 8/8 | -23% (-32% to -14%) | -23% (-35% to -8%) |
| medium and large | 14/14 | 14/14 | -16% (-24% to -8%) | -16% (-27% to -4%) |

- The gain is all on large projects. Nothing shows on the medium one.
- The new map without the hint: -4% (-18% to +14%) on medium and large. No clear difference, so the hint stays.
- `both` is slower on the clock (62 s against 35 s on average), because of long test runs that Claude chose to start.

On the first, faulty check plain passed 12/14 and `both` 14/14, which made it look like -28% per finished task. The
corrected check was applied to all arms of rounds 1 to 4 (`eval/results/regrade.jsonl`): every rebuilt answer passes.

## The hint: why no single good round should be trusted
The same text, unchanged, against plain Claude on medium and large projects: **23% cheaper in round 2, 4% dearer in
round 3.** Round 2 even had a range that left out zero (-38% to -4%), with one run per task.

## Round 5: rule, written and committed before the first run
**Frozen module.** After round 4 three things changed, none of them tuning: code now stands directly under its own file
name when two definitions share a name; the size limit also holds when a request names several large things; the hint,
same text, now ships in the module's SessionStart hook instead of the test setup. On all 7 medium and large
development tasks the map's answer is identical, character for character, to the one measured in round 4.

**Runs.** 40 on Haiku, 20 plain and 20 with the module (`codemap`, which now includes the hint). Three repeats for
callers-django, callers-hono, explain-outline and rename-django, two for the other four tasks. Only these runs are judged.

**Pass**, all of these, on medium and large projects together:
1. same-task cost is at least 10% lower than plain;
2. both 90% ranges (cost per finished task, and same-task cost) are entirely below zero;
3. the module passes at least as many runs as plain (corrected check);
4. on the small project the module is within 5% of plain, or its range includes zero.

**Then:** pass means the 4 locked tasks are run once on Sonnet. No pass means stop, with no third approach.

**Verdict**
- KEEP: passes, saves at least 20% (the target fixed before round 1), and the locked tasks show no drop in tasks passed.
- OPTIONAL: passes with 10% to 20%; or does not pass, but large projects alone (the one group named here in advance)
  have both ranges below zero and at least 10% saved.
- DROP: anything else.

## Round 5 result
Judged only on its own 40 runs, corrected check, 90% ranges. The module files were identical before and after the round.
A usage limit stopped it after 27 runs; the other 13 were run after it cleared.

| Projects | Passed, plain | Passed, module | Cost per finished task | Same-task cost | Mean clock time |
|---|---|---|---|---|---|
| small (26 files) | 2/2 | 2/2 | -3% (-12% to +10%) | -3% (-26% to +28%) | 16 s to 19 s |
| medium (430 files) | 7/7 | 7/7 | -9% (-19% to +3%) | -13% (-25% to +1%) | 30 s to 29 s |
| large (2,649 and 3,054 files) | 11/11 | 11/11 | -25% (-32% to -15%) | -25% (-34% to -16%) | 49 s to 82 s |
| **medium and large** | 18/18 | 18/18 | **-20% (-27% to -13%)** | **-21% (-28% to -13%)** | 41 s to 61 s |

On the first, faulty check: plain 16/18, module 17/18, -25% per finished task, same-task cost unchanged.

| Rule | Result | |
|---|---|---|
| same-task cost at least 10% lower | -21.2% | yes |
| both ranges below zero | -27% to -13%, -28% to -13% | yes |
| passes at least as many | 18 and 18 | yes |
| small project within 5%, or range includes zero | -3% | yes |

**Clock time.** All of the extra time is in one task, `callers-django`: with the module Claude started the same 70-second
Django test suite more often (rounds 4 and 5: up to 6 times in a run, plain 1 or 2). Time spent by the model itself was not longer. Without that task:
21 s with the module, 24 s plain. It happened in both rounds, so it may be a habit caused by the module. The cause is not known.

## Exam: the 4 locked tasks, Sonnet, once per side
| Task | Plain | Module | Cost |
|---|---|---|---|
| find-wagtail | pass, $0.0563 | pass, $0.0488 | -13% |
| rename-scrapy | pass, $0.0619 | pass, $0.0551 | -11% |
| explain-nest | pass, $0.2186 | pass, $0.1709 | -22% |
| callers-vue | pass, $0.1108 | pass, $0.1074 | -3% |
| **all** | 4/4 | 4/4 | **-15%** |

One run each, so no range can be given.

## After the exam: one safety fix
`eval/safety.mjs` found that a file edited to the same size, with its exact old date put back, kept its old first line in
the heading (the code below it was current). The index now compares the change time, which can not be set back that way.
On all 11 task prompts for medium and large projects and 280 other prompts in 7 projects the answers are identical to the
measured build, so the results above still describe it.

# Final improvement round
Rules: `eval/FINAL.md`. Corrections made during the round, all before the exam:

- **`twin-nest` is not valid** (`eval/dev/twin-nest/INVALID.md`): its prompt describes a symptom that can not happen. Its 7 runs
  count for no side, but they do count in the 80. `twin-pipes` replaces it. The three planted faults of the exam were checked again: real.
- **Three v1 runs had a silent map.** The fresh copy was less than two seconds old, so the index counted every file as changed.
  The runner now waits. The three runs are kept in `results/f1-silent.jsonl` and were repeated.
- One of those three hit the 15 minute limit: Claude had started the whole Django suite and then waited with `sleep 900`.

## What was changed, one step at a time (Haiku, 77 of 80 runs used)
Cents per run / seconds / passed. Few runs in each cell, so one cell proves nothing.

| Task | Plain | v1 (shipped) | c1 small map | c2 + no repeats, alert | c3 + test advice, `uses` | c4 sharper alert | c5 shorter lists | c6 new file for test output |
|---|---|---|---|---|---|---|---|---|
| callers-redirect | 1.41 / 52 / 2 of 2 | 0.82 / 114 / 2 of 2 | 1.23 / 34 / 1 of 1 | 1.13 / 72 / 1 of 1 | 0.96 / 29 / 1 of 1 | 0.99 / 69 / 2 of 2 | 1.23 / 38 / 2 of 2 | 0.85 / 47 / 2 of 2 |
| twin-django | 2.29 / 98 / 2 of 2 | 1.95 / 85 / 2 of 2 | 3.34 / 142 / 1 of 1 | 2.78 / 105 / 1 of 1 | 1.82 / 75 / 1 of 1 | 3.81 / 168 / 2 of 2 | 1.71 / 66 / 2 of 2 | 2.52 / 96 / 2 of 2 |
| twin-wagtail | 1.92 / 264 / 2 of 2 | 1.49 / 200 / 2 of 2 | 1.14 / 208 / 1 of 1 | 1.36 / 261 / 1 of 1 | | 1.27 / 168 / 2 of 2 | 1.23 / 202 / 1 of 1 | 1.42 / 162 / 2 of 2 |
| twin-pipes | 0.97 / 61 / 2 of 2 | 0.78 / 54 / **1 of 2** | | | | 0.88 / 95 / 2 of 2 | | 0.77 / 57 / 2 of 2 |
| callers-django | 1.43 / 181 / 2 of 2 | | | | | 0.86 / 100 / 3 of 3 | | 0.99 / 171 / 2 of 2 |

On the four hard tasks v1 cost 24% less than plain, and no new build was clearly cheaper than v1. **That was a warning, and I went to the exam anyway.**

## Five ideas nobody had tried here
From reading the 10 most expensive runs (`callers-django` 8 times, `explain-outline` 2 times). Their cost comes from many small steps:
lint, format and test again, search again, read files one by one.

1. **After an edit, name similar code elsewhere.** Tried. Names every copy in 5 tasks without a model; speaks after about 4 of 10 edits. Never spoke in the exam.
2. **After a changed call, name the other callers.** Tried, as part of 1.
3. **Keep test output in a file, format before testing.** Tried. Promising on the slow task, not proven. A fixed file name was a mistake:
   chats running at the same time overwrote each other. Fixed in c6.
4. Name other definitions with the same name in the map. Tried in c1, no effect seen.
5. Send only what this chat has not seen. Tried: six requests 33,980 to 7,399 characters. Not measured with a model.

## What to remember
- "Which lines did Claude mention later?" is a bad way to decide what to cut. Lines it did not mention had still saved it a reading step.
- Saving 1,000 tokens in the map is worth less than one extra step.
- If someone goes on: start from v1, keep its full text, and add **one** of the unproven parts at a time: no repeats, or the test advice.
  The code is in commit `b0ccca3`.
