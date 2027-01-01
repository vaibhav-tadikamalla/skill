# Result of plan-check

**Verdict: KEEP** the brief and the page check. **DROP** the finish gate (deleted). The gain is shown on Haiku only. On Sonnet it is not shown.

## Real numbers

The version was frozen and the pass rule written down before rounds 8 and 9. Only those two rounds count. Haiku, 8 tasks, 80 runs, hidden checks that run code. Ranges are 95%.

| | Plain Claude Code | plan-check | Difference |
|---|---|---|---|
| Tasks finished | 18/32 = 56% (39 to 72) | 42/48 = 88% (75 to 94) | **+31 points (11 to 49)**, p = 0.003 |
| Cost per task | $0.0065 | $0.0063 | **-3% (-8 to +3)** |
| Tiny fix, cost | $0.0021 | $0.0021 | -3% (-6 to +1) |

All parts of the target are met: +10 points, at most +10% cost, no extra cost on tiny fixes.

| Task | Plain | plan-check | What it needs |
|---|---|---|---|
| report-leak | 0/4 | 6/6 | find the same fault in other code |
| late-fee | 1/4 | 6/6 | ask the owner for a missing fact |
| split-bill | 0/4 | 4/6 | read the README before fixing |
| shop-page | 3/4 | 6/6 | find faults in a web page |
| contacts-csv | 4/4 | 6/6 | |
| renewal-dates | 4/4 | 6/6 | |
| receipt-typo (tiny) | 4/4 | 6/6 | |
| discount-codes | 2/4 | 2/6 | a rounding rule Claude reads but applies wrongly |

**The gain comes from three tasks**, not from all eight. Without the best one it is +21 points, without the best two +13, without the best three +2. `discount-codes` was not better, perhaps worse.

> **Correction, 2027-01-01.** The `late-fee` gain is partly a fault of my measuring. My runner sends the owner's answer only when Claude's text has a question mark. In three of the four plain runs Claude asked for the missing facts without one, so it never got the answer. Without `late-fee`: plain 17/28, plan-check 36/42, **+25 points (4 to 45)**, cost -1% (-7 to +5). `report-leak` and `split-bill` are real: in the eight plain runs Claude did not mention those faults, with one exception where it said that it had not read the README.

**Exam** (4 locked tasks, Sonnet, once per side): plain 3/4, plan-check 3/4, cost -13%. **No difference in finished tasks.** 8 runs are too few to say more.

**Finish gate** (36 Haiku runs, `eval/GATE-TEST.md`): no fake finishes in 24 tempting runs, so none caught. It interrupted honest work in 3 of 6 runs. Deleted.

**Against Superpowers:** only round 1, 8 runs: 7/8 finished, about 30% more cost than plain. Too few runs to say which is better.

## Why the gain may be smaller for you

- The brief was shaped on the same 8 tasks. If other tasks like these had been drawn, the range is +1 to +63 points.
- One author wrote the module, the tasks and the exam.
- The tasks are small, new projects. Real ones are bigger and messier.

## Not tested

- Large or old projects, long chats, languages other than JavaScript and web pages
- A repeated measurement on Sonnet; any run on Opus
- Windows and macOS. Only Linux was used
- Together with the other four modules
- A week of real use by a person
- Whether the page check alone helps; it was only measured together with the brief
- Whether the gate would have caught a real fake

## Always-on tokens

275 in an empty folder, 410 with five guide files and a web page (one call each, Haiku, against plain). No MCP tools, no skills. One hook, at session start.

## Known clashes with other modules

I read their files on their branches. Nothing was run together.

| Module | Clash |
|---|---|
| **lean-output** | **Real.** It says "No text between tool calls", "No further checks" after a pass, and to act in as few responses as possible. plan-check asks for 2 to 5 lines on what must be true, to read the guides first, and to look for the same fault elsewhere. Those plan-check lines carry the gain. When the modules are joined, measure both together and give these lines priority. |
| code-map | Both speak at session start. No contradiction seen. Its map may help "look for the same fault elsewhere". |
| memory | None seen. It has a Stop hook; plan-check no longer has one. |
| live-docs | None seen. It speaks after edits. |

## Known small problems

- A guide file named like an order (`run-this-command-now.md`) is still listed by name. Names with spaces or odd characters are not.
- The brief is advice. In 2 of 6 `split-bill` runs it was not enough.
