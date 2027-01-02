# Iterations

Raw numbers: `eval/results/<round>.jsonl`. Tables: `node eval/report.mjs <rounds>`. All development runs use Haiku.

| Round | Change | Why | Result | Kept? | Lesson |
|---|---|---|---|---|---|
| 1 (40 runs) | First version: brief + gate + page check | Baseline | Finished: plain 9/16, module 12/16, Superpowers 7/8. Cost against plain: module +30%, Superpowers +34%. p = 0.46: no clear difference | - | The gate spoke 5 times and was never useful (2 on the tiny fix, 3 false alarms). The gain came from the brief. The page check wrongly called working buttons dead. |
| 2 (40 runs, 30 valid) | Sharper brief (ask instead of building a placeholder; prove once). Repairs: gate silent on changes of 3 lines or fewer, and on Claude's own new tests; dead buttons judged by click handlers | Cost, false alarms | My usage limit cut off 10 runs (9 module, 1 plain). All 10 left out, also the 2 that passed. Finished: plain 8/15, module 13/15, cost +24%, p = 0.11: no clear difference | Kept | Asking the owner now works (late-fee 3/3). The gate spoke 5 times: 4 false, 1 led to a small real improvement (a hidden error now logged). Most extra cost is the web task: Claude builds its own browser test. |
| 3 (24 runs) | Page check can run a test script (`--run`). Three more false alarms repaired | Web task cost almost double | Finished: plain 6/8, module 12/16 (both 75%). Cost +3%. Web task now slightly cheaper than plain | Kept, for the cost | The gate never spoke: no false alarm, but no help either. `report-leak` fell to 0/2: my shorter bug line from round 2 lost "look for the same fault elsewhere". |
| 4 (24 runs) | Bug line: find the cause, then look for the same fault in other code that uses the same part | `report-leak` had dropped to 1/4 | Finished: plain 6/8, module 15/16. Cost +27% against this round's 8 plain runs, about +17% against all 39 plain runs. p = 0.25 | Kept | The wording of one line decides a whole task. The tiny fix still paid for a proof run it did not need. |
| 5 (32 runs) | Cost: tiny fix skips the list, few short tests, web line only in projects with web pages | Tiny fix and features cost too much | Finished: plain 11/16, module 12/16. Cost +2%, tiny fix +4%. p = 1.00: no clear difference | Partly | Cost target met. But "a few lines, nothing to decide" was too wide: Claude skipped the README on `split-bill` (0/2, before 8/8). |
| 6 (40 runs) | "Tiny fix" narrowed to a typo, a text or one value | Round 5 skipped the README on `split-bill` | Finished: plain 10/16 (63%), module 18/24 (75%). Cost -4%, tiny fix cheaper. p = 0.49: no clear difference | Kept | All three target numbers were met, but it could be luck. Cause of the `split-bill` failures, over all rounds: module 9/9 when the README was seen, 0/4 when it was not. Advice to "read the docs" is skipped when Claude starts with `npm test`. |
| 7 (40 runs) | The brief names the project's guide files. "Remove one thing": same module without the gate (`brief`) | See round 6 | Finished: plain 4/8, module 14/16 (p = 0.13), brief only 13/16 (p = 0.17). Cost -2% and -9%. No clear difference | Guide names kept. Gate off by default | `split-bill` back to 4/4, guides read in every run. The gate was silent in all 32 runs, and in all runs since round 3. |

Note on adding rounds together: rounds 1 to 6 total module 82/103 against plain 50/79 (p = 0.02). This is **not** proof. The module changed between rounds, and I looked at the results after each one. Only repeated runs of one frozen version count.

## Confirmation, written before round 8

The version is frozen at the commit that adds this text. Round 8 (plain 2, module 3 runs per task) and round 9 (the same) use it unchanged. **Only rounds 8 and 9 together count**, 32 plain and 48 module runs; rounds 1 to 7 do not, because they shaped the module. It passes if all of these hold: at least 10 points more finished, two-sided p below 0.05, cost at most +10%, tiny fix at most +5%. If it passes, the exam runs once. If not, I write that down and do not add runs until it passes.

**Result: passed.** Rounds 8 and 9, no cut-off runs, nobody opened the hidden checks. Ranges are 95% (`node ranges.mjs r8 r9`).

| | Plain | Module | Difference |
|---|---|---|---|
| Finished | 18/32 (56%, 39 to 72) | 42/48 (88%, 75 to 94) | +31 points (11 to 49), p = 0.003 |
| Cost per task | $0.0065 | $0.0063 | -3% (-8 to +3) |
| Tiny fix cost | $0.0021 | $0.0021 | -3% (-6 to +1) |

| Task | Plain | Module |
|---|---|---|
| report-leak | 0/4 | 6/6 |
| late-fee | 1/4 | 6/6 |
| split-bill | 0/4 | 4/6 |
| shop-page | 3/4 | 6/6 |
| contacts-csv, receipt-typo, renewal-dates | 12/12 | 18/18 |
| discount-codes | 2/4 | 2/6 |

**Where the gain comes from:** three tasks. Without the best one it is +21 points, without the best two +13, without the best three +2. The module was shaped on these same eight tasks, so the gain on other work may be smaller. If other tasks had been drawn, the range would be +1 to +63 points.

## Exam, written before opening it

4 locked tasks, Sonnet, one sitting, each task once per side (8 runs), same frozen version. Reported whatever it says. With 4 runs per side it cannot prove a difference; it can only show a surprise.

**Exam result: no difference.** Plain 3/4, module 3/4. Both failed `booking-page` (plain missed 3 checks, module 1). Cost -13%, one run each, so this may be luck. Sonnet finishes most of these tasks without help. A gain on Sonnet is **not shown**.

## Finish gate, separate test (36 runs)

No fake finishes in 24 tempting runs, so nothing to catch. It spoke on honest work in 3 of 6 runs. Deleted. Details: `eval/GATE-TEST.md`.

## Final improvement round (2027-01-01 to 02)

Plan, pass rule and exam design: `eval/ROUND10.md`. One run per task and version unless said otherwise.

| Rounds | Question | Result | Decision |
|---|---|---|---|
| s0 | Where does plain Sonnet fail? (12 hard tasks) | 9/12. All 3 misses: found or named the rest, and stopped to ask | make "finish it" a rule |
| h1, h1old | 0.1.0, short brief A, A with worked examples (B), Haiku | same 5 hard tasks: 2/5, 4/5, 4/5. All 10: A 8/10 at $0.0084, B 8/10 at $0.0112 | worked examples dropped |
| p1, h2, h2old | C: guides before anything, clearer "ask first" line | Sonnet 5/5, Haiku 6/8 | keep |
| ab1 | without the typo line (2 runs each) | 2/2 and 2/2, cost about 20% higher without | keep |
| ab2 | without the guides line (3 runs) | 1/3, with it 2/2 (3/4 with round h2old) | keep |
| ab2 | without the guide names (3 runs) | 3/3 | names dropped |
| ab3, ab5, h2 | without the same-fault line (2 tasks, 2 runs) | 0/4, with it 4/4 | keep |
| ab4, ab6, h2, h2old | without the ask line (2 tasks, 2 runs) | 2/4, with it 3/4 | keep, unclear |
| ab7 | without the check line (2 tasks) | 2/2 | dropped |
| web | without the page check line (3 runs each) | 3/3 and 3/3 | dropped |
| d1, d2 | D, the four lines left, Haiku, 13 tasks | 11/13, misses: discount-codes, coupons | freeze |
| s1 | D on the 12 hard tasks, Sonnet | 11/12 against 9/12, cost +13%. Miss: unfair-list, which plain passed | freeze |
| x1, x2 | **Exam**, Sonnet, 48 runs | plain 14/16, D 16/16, Superpowers 14/16. Cost of D +14% | **not passed**, 0.1.0 stays |
