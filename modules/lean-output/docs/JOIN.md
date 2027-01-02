# For the joining chat

## Take `rules.md` as it is

It is the best text we have: -34.9% and -40.2% on two sets of real tasks with Sonnet (`docs/RESULT.md`). Every other text we ran cost more.
**The old advice here, a three-line short set, is withdrawn. It was run and it was worse:** about 35% dearer than `rules.md` on Haiku, 5 of 6 passed.

| Text | Start-up tokens (Haiku) | Result |
|---|---|---|
| `rules.md`, shipped | 430 | best |
| new version (`eval/dev/rules/new.md`) | 249 | +30.9% on Sonnet, better tests (58 faults caught against 52) and fuller replies. Failed the exam |
| short set (`eval/dev/rules/short.md`) | not measured | about +35% on Haiku |

Fewer start-up tokens did not make the work cheaper.

## If you must change it

1. First to go: "No text between tool calls". It saves about 90 characters per run.
2. Want fuller replies? Use "Final reply: short, with your choices and limits the user must know." Want better tests? Add "New behaviour gets tests: one case per rule and limit in the request." Both were in the new version, which was 31% dearer. Their own share is not known.
3. Keep the three numbered steps, above all for Haiku: without them Claude made about twice as many calls.
4. Do not add a hook against big prints without a test on Sonnet. Ours never acted on Haiku and was deleted.

Keep as long as you can: "follow its callers up to the program's entry point". It guards against a failure we saw.

## Conflicts with plan-check

Read from branch `module/plan-check` at f7559ca (`docs/RESULT.md`, `src/brief.ts`). plan-check raised finished tasks from 56% to 88% on Haiku. **Where they conflict, plan-check wins.**

| Our rule | plan-check says | Do |
|---|---|---|
| No text between tool calls | note in 2 to 5 short lines what must be true | drop ours |
| As few responses as possible; first one short command | read the project's docs and rules first | plan-check wins, but try "one command shows the relevant files, docs included, and the failing output" first: dropping our steps cost 19 to 38% on Haiku |
| No further checks or re-reading | find the cause, then look for the same fault in other code | drop ours |
| Act at once on simple steps | if a fact only the user knows is missing, stop and ask | drop ours |
| Smallest change, no unasked features | fix the same fault in other places too | keep ours, add: "the same fault elsewhere is part of the job" |
| Never read a file over 300 lines whole | open the guides that bear on the task | keep ours; guides under 300 lines may be read whole |
| At most three short sentences | say what is still broken after 3 failed tries | use the reply sentence above |

They agree on one test run after the last edit, and on never weakening tests.

## The setting

Leave `skillListingMaxDescChars` out of the joined default. Alone it gave no clear saving on real work (-2.9%, range -7.6 to +2.1), and at 400 Claude stopped finding one skill.
Offer it as a choice. Never use 150.

## After joining

Measure plan-check alone, `rules.md` alone, and both, and count passes first. The savings and gains of the modules will not simply add up.

Offer the 5-minute cache price (`CLAUDE_CODE_PROMPT_CACHE_TTL=5m`) for unattended runs only: about 22% less by calculation, but a pause over 5 minutes pays for the whole chat again.
