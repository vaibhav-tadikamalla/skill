# State

- **Done:** sources studied (COMPARISON), design (DESIGN), module v0.1 (rules + trimming hook), 28 tests, 12 locked-hash tasks, runner and report.
- **Next:** round 1, 40 Haiku runs: `cd eval && python3 run.py --arms plain,lean --reps 2 --round r1 --parallel 8`, then `--arms ponytail --reps 1`.
- **Best result so far:** none measured.
- **Open problems:** pushing to GitHub is refused (403, the Claude GitHub App has no access to the repo). Work is only local until fixed.
- **Continue:** `scripts/fetch-sources.sh && npm install && npm test`, then the round in "Next".
- The 4 locked tasks have not been run with any model.
