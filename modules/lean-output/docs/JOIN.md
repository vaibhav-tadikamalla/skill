# For the joining chat

## The shortest set that should carry the saving

```
Read little: let grep, sed -n or a test's tail pick the lines. Print under 60 lines per command, never a whole file or diff over 300 lines. Send noisy output to a temp log, then search the log.
Write the smallest change that does the whole job. No unasked features, files or docs. Never drop validation, error handling, security or requested tests.
Any error in your last run is yours to fix first, never to explain away.
```

The first line stands for about two thirds of the saving seen in round w2, the second for most of the rest. The third prevents the failure of rounds 3 and 5.
**This short set was never run.** It is drawn from habits seen in the runs (`docs/RESULT.md`). Measure it before you claim a number: same tasks, `eval/run.py --set real`.

## Give up first, in this order

1. "No text between tool calls": saves about 90 characters per run.
2. "Final reply: at most three short sentences": 3% of the saving, and the user hears less about choices and limits. Better: "Short final reply; name choices and limits the user must know."
3. "Work in as few responses as possible", with steps 1 and 2: no fewer requests on Sonnet.
4. "No further checks or re-reading": plan-check's "Do not repeat checks that passed" says it more safely.
5. "Act at once on simple steps", "Keep commands plain": effect unknown.

Keep as long as you can: "follow its callers up to the program's entry point". It guards against a failure we saw.

## Conflicts with plan-check

Read from branch `module/plan-check` at f7559ca (`docs/RESULT.md`, `src/brief.ts`). plan-check raised finished tasks from 56% to 88% on Haiku. **Where they conflict, plan-check wins.**

| Our rule | plan-check says | Do |
|---|---|---|
| No text between tool calls | note in 2 to 5 short lines what must be true | drop ours |
| As few responses as possible; first one short command | read the project's docs and rules first | drop ours |
| No further checks or re-reading | find the cause, then look for the same fault in other code | drop ours |
| Act at once on simple steps | if a fact only the user knows is missing, stop and ask | drop ours |
| Smallest change, no unasked features | fix the same fault in other places too | keep ours, add: "the same fault elsewhere is part of the job" |
| Never read a file over 300 lines whole | open the guides that bear on the task | keep ours; guides under 300 lines may be read whole |
| At most three short sentences | say what is still broken after 3 failed tries | use the better sentence above |

They agree on one test run after the last edit, and on never weakening tests.

## The setting

Leave `skillListingMaxDescChars` out of the joined default. Alone it gave no clear saving on real work (-2.9%, range -7.6 to +2.1), and at 400 Claude stopped finding one skill.
Offer it as a choice. Never use 150.

## After joining

Measure plan-check alone, the short set alone, and both, and count passes first. The savings and gains of the modules will not simply add up.
