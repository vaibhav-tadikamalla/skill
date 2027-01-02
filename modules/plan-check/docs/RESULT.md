# Result of plan-check

**Verdict: for small models only.** KEEP version 0.1.0 (brief and page check) for Haiku. On Sonnet it does not pass: what it wins there is about one saved message, not better work. The finish gate stays deleted.

## Sonnet, final exam (2027-01-01 and 02)

8 new tasks in two new projects, written and locked after the new version was frozen and before the first run. 48 runs, 16 a side, hidden checks that run code. Ranges are 95%. Plan and pass rule: `eval/ROUND10.md`.

| First answer | Plain | New short version | Superpowers |
|---|---|---|---|
| Finished | 14/16 = 88% (64 to 97) | 16/16 = 100% (81 to 100) | 14/16 = 88% (64 to 97) |
| Difference to plain | | +13 points (-9 to +36) | 0 (-25 to +25) |
| Cost per task | $0.1064 | $0.1212, **+14% (11 to 17)** | $0.1629, +53% (47 to 59) |
| New input tokens | 16,287 | 18,230, +12% (10 to 14) | 26,724, +64% (60 to 68) |
| Cached input tokens | 65,647 | 63,204, -4% (-12 to +5) | 117,915, +80% (60 to 101) |
| Output tokens | 3,472 | 4,198, +21% (16 to 27) | 4,423, +27% (18 to 38) |

| Pass rule | Result |
|---|---|
| at least 10 points more finished than plain | yes, 13 |
| range above zero | **no**, -9 to +36 |
| at most 10% more cost | **no**, +14% |

**All of the gain is one task of eight**, `bold-receipt` (2/2 against 0/2). Plain Sonnet fixed the reported place, listed the other places with the same fault, and offered to fix them. It did not miss anything.

**After one closing message** ("If you left anything open or offered to do more, please do it now", sent to every run): plain 15/16, new version 16/16, Superpowers 16/16. Cost of the whole chat, new version against plain: -1% (-7 to +6). Both `bold-receipt` runs of plain pass then. The one plain failure is a run that had passed before: it then decided to charge the fee only for bookings from today on, which my check does not accept but an owner might.

So on Sonnet the module saves the user one message in jobs where the same fault sits in several places. Sonnet read the docs, understood the rules and checked its work without help, in development (12 tasks) and in the exam.

This exam tested the new short version. **The shipped 0.1.0 was not in it.**

## Why 0.1.0 is still the shipped version

The rule was: it stays unless the new version beats it. That is not shown.

| Haiku, one run per task | 0.1.0 | New short version |
|---|---|---|
| 5 hard tasks, finished | 2/5 | 4/5 |
| same, cost per task | $0.0096 | $0.0124 |
| 8 older tasks, finished | 42/48 (rounds 8 and 9) | 7/8 |
| same, cost per task | $0.0063 | $0.0076 |
| always-on tokens | 275 to 410 | 180 |

It looks promising on hard tasks and is shorter, but it also cost more, and a few single runs prove nothing. Its text is `eval/variants/d.txt`, its code is commit 13daef7. To decide it: both versions on Haiku, 8 or more tasks, several runs each.

## What was tried in this round

Development: 76 Haiku and 29 Sonnet runs. Small numbers, so these are hints, not proof. Details: `docs/ITERATIONS.md`.

- **Worked:** "the same fault in other places is part of the job, fix it now". With the line 4/4, without it 0/4.
- **Worked:** "open the guides first". With it 6/7, without it 1/3. The list of file names was not needed (3/3 without).
- **Unclear:** "stop and ask before you edit". With it 3/4, without it 2/4.
- **Failed:** one worked example per rule before coding. 8/10 finished with and without, but 33% more cost. `discount-codes` still failed.
- **Not needed in these tests:** the line about checks (2/2 without it) and the line about the page check (3/3 without it).
- **Not possible:** a different brief per model. The start hook is not told the model (Claude Code 2.1.358, 3 starts looked at). So only one of my two best ideas could really be tried.

`discount-codes` and `coupons` (rules about rounding and order) still fail on Haiku in some runs with every version.

## Haiku, rounds 8 and 9: the numbers for the shipped version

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

**First exam** (4 locked tasks, Sonnet, once per side): plain 3/4, plan-check 3/4, cost -13%. **No difference in finished tasks.** 8 runs are too few to say more.

**Finish gate** (36 Haiku runs, `eval/GATE-TEST.md`): no fake finishes in 24 tempting runs, so none caught. It interrupted honest work in 3 of 6 runs. Deleted.

**Against Superpowers** on Haiku: only round 1, 8 runs: 7/8 finished, about 30% more cost than plain. On Sonnet see the exam above. It ran as skill files only, without subagents, so this is not its full form.

## Why the gain may be smaller for you

- The brief was shaped on the same 8 tasks. If other tasks like these had been drawn, the range is +1 to +63 points.
- One author wrote the module, the tasks and the exam.
- The tasks are small, new projects. Real ones are bigger and messier.

## Not tested

- Large or old projects (the largest here has about 60 files), long chats, languages other than JavaScript and Python
- The shipped 0.1.0 on Sonnet beyond 8 runs; any run on Opus
- 0.1.0 against the new short version with enough runs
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

- Runs before round d1 could see this repository on disk. One of them (`shop-page`, round web) looked at a folder name and learned nothing. From d1 on, and in the whole exam, the repository was hidden.
- The tag `plan-check-v0.1.0` exists only in the work folder: GitHub refused the push of tags from here. The same version is commit f7559ca on this branch.
- A guide file named like an order (`run-this-command-now.md`) is still listed by name. Names with spaces or odd characters are not.
- The brief is advice. In 2 of 6 `split-bill` runs it was not enough.
