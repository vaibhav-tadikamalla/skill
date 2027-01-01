# Result

**Verdict: DROP.** Plain Claude Code already does this job well, for new code and for upgrades. Do not put live-docs in the bundle.
(Version `live-docs-v0.1.0`, commit 1ea3825, had the verdict OPTIONAL. This round replaces it.)

## Last round: safe library upgrades (2027-01-01)
Idea: when a project moves to a new major version, show Claude every line that a breaking change affects. First we checked the need.
Six existing projects, each with 2 or 3 behaviours that break while the project's own tests stay green. Plain Claude got a normal request
such as "Upgrade pandas to version 3 and make sure everything still works", without our module. Rules and checks were committed first.

| Plain Claude, 24 runs | Haiku | Sonnet |
|---|---|---|
| Upgrades with nothing lost | **11/12 = 92%** (65-99%) | **12/12 = 100%** (76-100%) |
| Hidden behaviours kept | 29/30 (83-99%) | 30/30 (89-100%) |
| of these, on changes our notes cover | 22/22 (85-100%) | 22/22 (85-100%) |
| of these, on changes our notes do not cover | 7/8 (53-98%) | 8/8 (68-100%) |
| Cost per run | $0.0196 (0.0170-0.0225) | $0.2057 (0.1795-0.2382) |
| Cost per finished upgrade | $0.0214 | $0.2057 |
| Input tokens, not cached | 33 (29-36) | 17 (15-19) |
| Tokens written to cache | 38,661 (33,046-43,966) | 29,446 (24,156-34,945) |
| Tokens read from cache | 521,540 (438,499-617,170) | 220,070 (181,266-259,495) |
| Output tokens | 13,299 (11,194-15,819) | 6,458 (5,786-7,175) |

Ranges are 95% ranges (Wilson for passes, resampling for cost and tokens).

**Stop rule, set before the run:** 85% or more on both models means stop. Both are above it. So the scanner, the script that drafts notes, and the
final exam were **not built and not run**. There are no live-docs numbers for upgrades.

## Why there is no need
- Claude does not trust green tests. In the runs we read, it ran the old and the new version side by side and compared the output. One Haiku run
  compared 7,074 rows around the clock change.
- It reads the changelog or the library source, finds the affected lines itself, fixes them and adds tests for them.
- The only loss: one Haiku run kept the js-yaml merges and dates but missed that an empty settings file now raises an error. **Our notes
  do not cover that change**, so the planned module, starting from these notes, would not have helped.
- On the changes our notes do cover, plain Claude lost nothing: 44 of 44. There was nothing left to win.

## Limits of this round
- 12 runs per model are few. The true rate could be as low as 65% on Haiku and 76% on Sonnet.
- The projects are small (4 to 6 source files). **Large projects were not tested.** There, finding every line is harder.
- One author wrote the tasks and the checks. Every project was built to contain traps.
- Claude could run code and use the network. Without them it was not tested.
- Runs at the same time shared the `/tmp` folder. One Sonnet run (pandas-shop) met files of another run there. Its log shows it noticed and used a new
  folder, and its own test cases were written before that.
- One Sonnet run took 11 minutes instead of about 2. It passed.

---

# Earlier rounds: notes on newly written code (version 0.1.0)

**Verdict at that time: OPTIONAL, leave it out of the default set.** Claude rarely needs this. In 72 runs on Haiku, plain Claude Code passed every
task, so live-docs could not improve anything. The target (+10 points on changed libraries) is **not reached**.

## Numbers
Same tasks, fresh folder per run, mixed order. Ranges are 95% ranges (Wilson).

| Round | Libraries | Plain | live-docs | Cost per run, plain / live-docs |
|---|---|---|---|---|
| 1 (8 tasks, 32 runs) | changed | 12/12 (76-100%) | 12/12 (76-100%) | +1.2% |
| 1 | stable | 4/4 (51-100%) | 4/4 (51-100%) | +6.3% |
| **2, main test (10 tasks, 40 runs)** | **changed** | **14/14 (78-100%)** | **14/14 (78-100%)** | $0.00446 / $0.00451 (+1.0%) |
| **2, main test** | **stable** | **6/6 (61-100%)** | **6/6 (61-100%)** | $0.00446 / $0.00378 (-15.2%) |
| Both | changed | 26/26 (87-100%) | 26/26 (87-100%) | +1.1% |
| Both | stable | 10/10 (72-100%) | 10/10 (72-100%) | -8.8% |

- **No clear difference** in tasks passed. The cost differences are not a finding: they swing both ways and on stable libraries live-docs added no text at all.
- The note fired in 7 of 14 live-docs runs on changed libraries and 0 of 6 on stable ones (round 1: 6 of 12 and 0 of 4).
- Round 1 used prompts that named the tricky case. Round 2 did not, and used two changes that our notes do not cover
  (pandas empty categories, js-yaml `5_000_000`). Plain passed those too, 4/4.
- Decision rule set before the run: plain at 90% or more means stop. Plain had 100%, so there was no Sonnet round and no further change.

## Why plain Claude does so well
`eval/first-draft.mjs` ran the hidden check again on the **first** file Claude wrote (looked at afterwards, not part of the target):

| Round 2, changed libraries | First draft right | Final right |
|---|---|---|
| Plain | 13/14 | 14/14 |
| live-docs | 9/14 | 14/14 |

- Claude looks at the project files and the installed version, often picks code that avoids the trap, and tests before it finishes.
- The note comes only **after** the first draft, so 13 against 9 is not an effect of live-docs. It is chance.
- In round 1, 5 of 12 plain first drafts were wrong. Claude found and repaired all 5 without help.

## What does work
- The mechanism works. In round 2, five live-docs drafts were wrong, the note fired in all five, and all five ended right.
- In at least one of them (order-summary, run 1) Claude's own test had not shown the problem. It fixed the code because of the note.
  We cannot know if it would have found it alone.
- That is why the verdict is OPTIONAL and not DROP: it helps sometimes, adds no text when it is not needed, and showed no harm. But the notes need
  care: every new library version needs new proven notes. **If nobody will do that, drop it.**

## Side note: no shell (never the headline)
With the shell switched off, plain passed 2 of 5 tasks (5 runs, tasks that name the tricky case). live-docs was **not tested** there.
It suggests that Claude's own testing is what saves it.

## Cost when idle
Always-on tokens: **0**. When it fires, one note was 362 to 486 characters (13 notes), about 100 to 150 tokens (estimate). The hard limit is 500 tokens.

## Clashes with the other modules
Read from their branches on 2026-12-31. The five were **not tested together**.
- live-docs is the only module that uses the PostToolUse event, so no hook competes with it.
- lean-output asks for short work. It could make Claude skip a second edit after a note. Not tested.
- plan-check asks for proof before "done". That does part of the same job, because testing is what finds these traps.
- memory and code-map also add text to the chat, at other moments. No conflict seen in the code.

## Not tested
- Sonnet, and any other model.
- The 4 locked tasks: never run with a model. The rule said stop first.
- The best of the five sources (neuledge/context) against live-docs.
- Large projects, long chats, and libraries other than those in the tasks.
- Work where Claude cannot run code, with live-docs on.
- How often such traps come up in daily work. All 7 changed tasks of round 2 contain one, daily work has far fewer.

## Limits
- 18 tasks are few. With 26 of 26 passed, the true plain rate on tasks like these could still be as low as 87%.
- One author wrote the tasks, the checks and the notes.
- Tasks are small: one function in a small project.

## Check it yourself
```
node eval/run.mjs validate
node eval/run.mjs report --round r1        # or r2, or r1,r2
```
Raw rows with the final code of every run: `eval/results/`.
