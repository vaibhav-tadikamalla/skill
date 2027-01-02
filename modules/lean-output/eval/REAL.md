# Real-work round: rules fixed before the first run

**Projects.** pallets/click `fb0a8e1` (Python, BSD-3) and tj/commander.js `6d7d114` (JavaScript, MIT), both with 1,400 to 2,700 of their own tests.
They are downloaded by `scripts/fetch-eval-repos.sh` and never committed.

**Tasks** (`real/`): r1 aliases for commands, r2 four bugs behind 47 failing tests, r3 a new option rule with types and docs,
r4 three user reports without a failing test, r5 a data view of the command tree. The hidden checks run code, then the project's own original tests.

**Sides**, Sonnet, medium effort, 2 runs each (40 runs): `plain`; `setting` (short start-up list only); `ponytail` (its rule text); `lean+set` (our rules and the setting).

**Pass rule.**
1. Tasks passed comes first. lean+set must pass at least as many of its 10 runs as plain. If not: no saving counts, the verdict cannot be KEEP.
2. KEEP needs at least 20% lower cost per finished task than plain, with the 90% interval fully below 0.
3. Rules effect = lean+set against setting. Setting effect = setting against plain. If the interval includes 0: "no clear difference".
4. OPTIONAL: no drop in passes and a clear saving under 20%, or only one part helps. DROP: no clear saving, or fewer passes that a fix does not repair.
5. A run stopped by a usage limit or an API error is run again and is not a result. A run that reaches the time limit (15 min) or the $3 cap is a fail.
6. Every failed run is read. At most one fix, then new runs. Old runs stay in the report.

**Skill test** (`skilltest.py`): 10 requests that should start a skill, Haiku, normal list (limit 1536) and short list (150), 20 runs.
Right = the expected skill is called in the first four turns. If the short list gives fewer right picks, a longer limit is measured too.

Limits of this design: five tasks and two runs per side is small. A drop of one or two passes can be luck, and so can equal passes.
The tasks were written by the author of the rules, but before any run on them.

---
**Note, 2027-01-01, before round w2.** Round w1 used the start-up list limit 150. The skill test then showed that 150 hides skills
(right skill 8 of 20, against 24 of 40 with the normal list), so the setup command now writes 400, and w1 measures a version we no longer ship.
w1 had 19 of 40 runs when a usage limit stopped it, so fewer than half. It is stopped there, and its 19 rows are kept and reported separately as "150".
(The first version of this note said 25 runs and planned to finish w1. That was a counting mistake: 6 of the 25 had not run.)

Round w2 starts from zero with 40 runs: `plain`, `set400` (setting 400 only), `ponytail`, `lean+400` (our rules and 400). Same 5 tasks, Sonnet, 2 runs each.
The pass rule above is unchanged; `lean+400` takes the place of `lean+set`, and `set400` the place of `setting`. Rows with 150 and 400 are never mixed.

**One check was wrong and is corrected before w2.** The r4 check demanded that the tests Claude writes also pass on the unchanged upstream library.
The task never said that. The plain, setting and ponytail runs of w1 fixed a related fault that upstream still has, tested it, and were failed for it.
lean+set left that fault in and passed. So the mistake favoured our side. The corrected check asks only what the task asks:
each of the three bugs, put back, must make more tests fail. All four w1 runs pass it (`replay.py` repeats their edits without a model).
The first scores stay in `results/w1-150.jsonl`, the corrected ones are in `results/w1-150-rescored.jsonl`.
