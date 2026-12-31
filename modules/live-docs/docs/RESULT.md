# Result

**Verdict: OPTIONAL. Leave it out of the default set.** Claude rarely needs this. In 72 runs on Haiku, plain Claude Code passed every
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
