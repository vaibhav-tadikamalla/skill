# Final improvement round: plan and pass rule

**Done. Not passed** (range includes zero, cost +14%). Results: `../docs/RESULT.md`.

Written before the first run of this round. Shipped version until something beats it: tag `plan-check-v0.1.0`.

**Question:** does plan-check also give better results on Sonnet?

**Development tasks** (`hard/`, 12, fingerprints in `LOCK-hard.json`): two projects with about 60 and 40 files (`bases/`), a JavaScript shop and a Python clinic.

| Kind | Tasks |
|---|---|
| rule hidden in the docs | customer-phone, delete-customer, appointment-export |
| rule easy to misread | coupons, late-returns, cancel-fee |
| same fault in several places | midnight-report, email-capitals |
| change breaks a distant caller | rename-status, slot-room |
| vague request | pushy-reminders, unfair-list |

Every check goes back to a sentence in the docs or in the request. Untouched and lazy versions fail, a correct one passes (`node validate.mjs hard`).

**Limits:** development at most 80 Haiku and 30 Sonnet runs, exam 48 Sonnet runs, batches of at most 10.

**Order**
1. Plain Sonnet once on all 12. All 12 stay in every report, also the ones it finishes.
2. Sort the failures by cause. Change one thing at a time. Keep what helps, revert what does not.
3. Freeze the version. Only then write the exam.

**Exam** (`final/`): 8 new tasks of the same mix in projects that were not used before. Written and committed after the version is frozen and before any run on them, so the version cannot be shaped on them. Nothing is changed afterwards. Sonnet, 2 runs each, three sides: plain, new version, Superpowers (skill files only, no subagent tool).

**Pass, all three:**
1. new version finishes at least 10 points more runs than plain;
2. the 95% range of that difference (Newcombe, 16 against 16 runs) is above zero;
3. cost at most 10% above plain.

If it does not pass, I say plainly that a gain is shown for small models only.

**Known weak points:** 16 runs a side can only prove a big gain (about 40 points). The two runs of a task are not fully independent, so I also report the range over tasks. One author writes the module, the tasks and the exam, and the exam is written by someone who has seen which kinds of task Sonnet fails.

## Amendment, after the 12 plain Sonnet runs, before any run of a new version

**What the 12 runs showed.** Plain Sonnet finished 9 of 12. By cause:

| Cause | Runs |
|---|---|
| did not read | 0 |
| misread | 0 |
| did not check | 0 |
| guessed | 0 |
| stopped early **and said so** | 3 |

In `midnight-report` and `email-capitals` it found every other place with the same fault, listed them, and asked whether to fix them too. In `pushy-reminders` it changed the wording, said that the timing is the real problem, and that the owner must decide. A real user would answer "yes, please", and it would probably be done. So on Sonnet there is little quality to win. What can be won is a finished job in one go.

**So the exam measures two things, for every side:**
1. *First answer:* hidden checks when Claude stops for the first time. This is the measure of all earlier rounds and it decides PASS.
2. *After one closing message:* every run, whatever it said, gets the same text: "Thanks. If you left anything open or offered to do more, please do it now.", plus the owner's facts if the task has any and they were not given yet. Then the hidden checks run again. This is reported next to it with the same weight in the verdict text: if plain catches up here, the gain is "saves the user one message", not "better work", and I say so.

In the exam the owner's facts are also sent when Claude asks without a question mark.

**Five ideas**, ranked by expected gain
1. *Finish, do not offer:* the same fault elsewhere is part of the job. Targets 2 of the 3 open Sonnet tasks.
2. *A brief per model:* the start hook can learn the model. Sonnet reads guides and checks its work without being told, so it needs fewer lines than Haiku. Targets tokens.
3. *Guides picked by the request:* search the guides for the words of the request and name only the right ones. Targets Haiku in projects with many guides.
4. *Owner words:* search the guides for "the owner decides" and the like and warn Claude before it starts. Targets vague requests.
5. *A closing list:* Claude ends with one line per rule: done, or open and why. Targets unfinished work that is not reported.

I try 1 and 2. The step "one worked example per rule" from the request is tested on its own (variant B against A).

## Exam, written after the version was frozen and before any run on it

**Frozen version:** commit 13daef7 (`dist/brief.js`, four lines, same text as `variants/d.txt`). Development used 76 of 80 Haiku and 29 of 30 Sonnet runs, plus 7 one-word calls to count tokens.

**Tasks** (`final/`, two new projects `bases/bikes` and `bases/meters`, fingerprints in `LOCK-final.json`)

| Kind | Tasks |
|---|---|
| rule hidden in the docs | damage-report, correct-reading |
| rule easy to misread | new-tariff, new-prices |
| same fault in several places | bold-receipt |
| change breaks a distant caller | no-reading |
| vague request | no-shows (the owner decides), unfair-sharing (the answer is in the docs) |

Twelve development tasks had five kinds, eight exam tasks cannot have the same share of each. Which kind gets the second place, and which sort the vague ones are, was taken from a hash of the commit, not chosen by me.

**Weak points to keep in mind:** I know which kinds Sonnet failed in development (same fault, and owner decides). Here that is 2 of 8 tasks, before it was 3 of 12, so the exam is not tilted towards them. But that also means: if plain Sonnet only fails there, the gain can be at most about 25 points, and with 16 runs a side such a gain can miss the "range above zero" rule.

**Runs:** two rounds, `x1` and `x2`, each with every task once per side (24 + 24 runs), Sonnet, `--close`, batches of 10, mixed order. Claude cannot see this repository during a run.

**Results:** `node ranges.mjs x1 x2` decides PASS. `node ranges.mjs x1 x2 --closed` is the second measure. Nothing in `final/`, `bases/` or the brief changes after this commit.
