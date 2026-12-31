# State

- **Done:** COMPARISON, DESIGN, module v0.1 (rules v4, trimming hook, opt-in setup), 36 tests, 12 tasks locked by hash, 7 Haiku rounds, Sonnet confirmation, exam on the 4 locked tasks, REVIEW, README.
- **Best result:** with setup, Haiku -20.5% [-24.0, -16.6] on 48 runs; Sonnet -23.9% [-28.2, -18.8] on 16 runs; locked tasks on Sonnet -24.7% (one run each). No failed run in 100 runs with rules v4.
- **The locked tasks have now been used once.** A new milestone needs new locked tasks for a fair exam.

## Open problems

1. Pushing to GitHub was refused (403: the Claude GitHub App has no access to the repo). No pull request yet. A git bundle was sent to the user as backup.
2. The trimming hook fired 0 times in those 100 runs: unproven.
3. Ponytail's text was measured only once per task, on Haiku. It needs a fair Sonnet comparison.
4. Not tested: long sessions, a real messy project, Opus, Windows, macOS, whether shorter skill descriptions make Claude miss a skill.

## Next

1. Push, open the draft pull request into main.
2. Round 8 (Sonnet, 40 runs): plain, Ponytail text, rules alone, rules+setup, setting alone, on the 8 development tasks x1:
   `cd eval && python3 run.py --arms plain,ponytail,lean,lean+set,setting --reps 1 --model sonnet --round s2`
3. Decide on the trimming hook: write 2 new tasks where Claude cannot expect noisy output. If it still does not fire or help, delete it.
4. Test one long session (several requests in one chat) and one real open source project.

**Continue in a new chat:** read this file, then `scripts/fetch-sources.sh && npm install && npm test && python3 eval/selftest.py`.
