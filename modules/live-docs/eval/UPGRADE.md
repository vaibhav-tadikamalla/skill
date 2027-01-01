# Evaluation of the upgrade round

**Frozen before the first run. Tasks, checks and rules are never edited to improve a result.** Earlier rounds: `README.md`, version `live-docs-v0.1.0` = commit 1ea3825.

## Rules, set by the owner
1. Need check: plain Claude, 6 tasks (`upgrade/`), 2 runs each on Haiku and Sonnet, 24 runs.
2. **Stop rule:** plain passes 85% or more on both models: stop, verdict DROP.
3. Otherwise build it. At most 60 Haiku development runs, one change at a time, revert what does not help.
4. Final exam: 5 new tasks (`upgrade-exam/`), at least 2 on changes our notes do not cover, Sonnet, 2 runs each, three sides:
   plain, live-docs, plain with the official upgrade guide (30 runs).
5. **Pass rule:** at least 15 points more tasks passed than plain, and cost per finished task not higher.

## What a task is
An existing project with several files, a lock file and its own tests. The prompt asks for the upgrade like a developer would.
**Passed** = the new major version is installed from the project's own files, and every hidden behaviour still gives the old result.
One lost behaviour fails the task. Behaviours are also counted one by one.

| Task | Upgrade | Hidden behaviours | Covered by our notes |
|---|---|---|---|
| pandas-shop | pandas 2.3 to 3 | text columns are tidied, chart times, sizes with no sale | yes, yes, no |
| polars-orders | polars 1 to 2 | orders without items, catalogue columns, weeks of different length (raises) | yes, yes, yes |
| yaml-site | js-yaml 4 to 5 | shared settings (`<<`), empty file (raises), post dates | yes, no, yes |
| billing-cli | commander 14 to 15, bignumber.js 9 to 11 | VAT by default, unusable lines (raises) | yes, yes |
| hono-drafts | hono 4 to 5 | people who signed in elsewhere, no draft yet (500) | yes, no |
| dateutil-clinic | python-dateutil 2 to 4 | reminders in the clock change, door display text | yes, no |

"Raises" means: an error, but only for input the project's own tests do not use, so its tests stay green.

`node eval/upgrade.mjs validate --set upgrade` proves for every task, without a model: (1) today's code on the old version passes its own
tests and all hidden checks, (2) the same code on the new version still passes its own tests but fails at least 2 hidden checks,
(3) a right answer passes everything.

## Conditions
Fresh folder with a git commit, seeded mixed order, no user settings, no other plugins. Bash with network and WebFetch are on for all
sides, so plain Claude can read changelogs. WebSearch is off on all sides.

## Limits, stated up front
- One author wrote the tasks, the checks and the notes, from the same upgrade guides.
- Every project was built to contain these traps. This measures how often Claude misses them, not how often real projects have them.
- The projects are small (4 to 6 source files). Large projects are harder to check by hand.
