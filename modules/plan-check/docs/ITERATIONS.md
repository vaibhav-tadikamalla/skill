# Iterations

Raw numbers: `eval/results/<round>.jsonl`. Tables: `node eval/report.mjs <rounds>`. All development runs use Haiku.

| Round | Change | Why | Result | Kept? | Lesson |
|---|---|---|---|---|---|
| 1 (40 runs) | First version: brief + gate + page check | Baseline | Finished: plain 9/16, module 12/16, Superpowers 7/8. Cost against plain: module +30%, Superpowers +34%. p = 0.46: no clear difference | - | The gate spoke 5 times and was never useful (2 on the tiny fix, 3 false alarms). The gain came from the brief. The page check wrongly called working buttons dead. |
