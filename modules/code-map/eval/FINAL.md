# Final improvement round: rules, fixed before the first run

Written and committed before any run of this round. Not to be edited to improve a score.

## Development tasks (Haiku, at most 80 runs)

- Four harder tasks in large projects: `twin-django`, `callers-redirect`, `twin-wagtail`, `twin-nest`.
  Each has the same fault in 2 to 4 places. The hidden check fails when any one place is left out; `verify` proves that.
  The faults are planted in the project's last commit, and the tests that would show them are removed from the copy.
- Two tasks in one project of 931 source files (sphinx): `mid-callers-sphinx`, `mid-twin-sphinx`.
  The map pays there if the new version is cheaper than plain and the 90% range excludes 1. Otherwise the limit stays above that size.
- Older tasks used again: `callers-django` (the slow one), and others when a change needs them.
- One change at a time. A change stays when it lowers cost or tokens, or finds more, and passes no fewer tasks.

## Exam (Sonnet, `eval/final/`)

Five tasks in two large projects not used before: typeorm (3,645 source files) and ansible (1,837).
Four are about completeness: `twin-typeorm`, `callers-typeorm`, `twin-ansible`, `callers-ansible`. One is a plain search for a fault: `find-typeorm`.
Two runs for each task and side. Sides: `plain`, `v1` (commit 07bbccb, the version before this round), `codemap` (new), `codegraph` (offline, telemetry off).
That is 40 runs. The output of the module for these tasks is not looked at before the exam, and nothing is changed after it starts.

**The new version passes, and is shipped, only if all four are true:**

1. it passes at least as many runs as every other side;
2. its cost per passed task is lower than plain's;
3. its cost per passed task is lower than v1's;
4. its average time is at most 10% above plain's.

Otherwise v1 stays the shipped version. The goal of 30% lower cost than plain is reported separately.
Costs, times and input, output and cached tokens are reported with 90% ranges from resampling runs within each task.
When a range includes "no difference", it is written as "no clear difference", even when the rule above is met.
