# Iterations

Raw numbers: `eval/results/<round>.jsonl`. Tables: `node eval/report.mjs <rounds>`. All development runs use Haiku.

| Round | Change | Why | Result | Kept? | Lesson |
|---|---|---|---|---|---|
| 1 (40 runs) | First version: brief + gate + page check | Baseline | Finished: plain 9/16, module 12/16, Superpowers 7/8. Cost against plain: module +30%, Superpowers +34%. p = 0.46: no clear difference | - | The gate spoke 5 times and was never useful (2 on the tiny fix, 3 false alarms). The gain came from the brief. The page check wrongly called working buttons dead. |
| 2 (40 runs, 30 valid) | Sharper brief (ask instead of building a placeholder; prove once). Repairs: gate silent on changes of 3 lines or fewer, and on Claude's own new tests; dead buttons judged by click handlers | Cost, false alarms | My usage limit cut off 10 runs (9 module, 1 plain). All 10 left out, also the 2 that passed. Finished: plain 8/15, module 13/15, cost +24%, p = 0.11: no clear difference | Kept | Asking the owner now works (late-fee 3/3). The gate spoke 5 times: 4 false, 1 led to a small real improvement (a hidden error now logged). Most extra cost is the web task: Claude builds its own browser test. |
| 3 (24 runs) | Page check can run a test script (`--run`). Three more false alarms repaired | Web task cost almost double | Finished: plain 6/8, module 12/16 (both 75%). Cost +3%. Web task now slightly cheaper than plain | Kept, for the cost | The gate never spoke: no false alarm, but no help either. `report-leak` fell to 0/2: my shorter bug line from round 2 lost "look for the same fault elsewhere". |
