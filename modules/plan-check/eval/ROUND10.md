# Final improvement round: plan and pass rule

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
