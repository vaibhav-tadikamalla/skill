# Evaluation

**Target, fixed before the first measured run:** at least 20% lower total cost per finished task than plain Claude Code,
with no drop in tasks passed.

- `tasks/`: 8 development tasks. `locked/`: 4 final-exam tasks, run only at a milestone (`--locked`).
- Each task has `setup`, `PROMPT`, `check` (runs code, no AI judge) and `solve` (reference, used only by `selftest.py`).
- `selftest.py` proves each check fails on the untouched project and passes on the solution.
- `LOCK.sha256` holds the hashes of the tasks. `run.py` refuses to start if one changed.
- Cost per finished task = total cost of all runs of an arm / runs passed.
- Comparison between arms: per task mean cost, then the total over tasks, with a 90% bootstrap interval over runs.
  If the interval includes 0, the result is "no clear difference".

Run: `python3 selftest.py`, then `python3 run.py --arms plain,lean --reps 2 --model haiku --round r1`.
Report: `python3 report.py r1`.
