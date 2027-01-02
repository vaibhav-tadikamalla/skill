# State (2027-01-02)

- **Shipped: 0.2.0, unchanged** (commit 6558b40; the tag `lean-output-v0.2.0` exists only in the old session, GitHub refused it). Draft pull request: #1.
- **Final improvement round: done.** The new version failed its exam: 31% dearer than today's version. Nothing of it is shipped. Its text is kept in `eval/dev/rules/new.md`.
- **Best proof:** final exam, 5 new tasks in 2 new projects, Sonnet, 40 runs: today's version -40.2% [-42.5, -37.5] against plain, same passes. The goal of 40% is met there; on the older tasks it was -34.9%.
- **Not brought back:** test quality. Our runs' tests caught 52 of 66 planted faults, plain's 59. Replies stay short.
- Start-up tokens: +430 (the 250 target was met only by the version that lost).
- Hook against big prints: built, tried, deleted.

## Open problems

1. Better tests and fuller replies cost money, and we do not know which line costs how much on Sonnet.
2. Haiku was a poor guide for tests of reading rules: it never prints in bulk.
3. The exam tasks are now used up too.
4. With setting 400 Claude no longer starts the `claude-api` skill by itself (0 of 3, normally 4 of 4).

## Next

1. In the joining chat: read `JOIN.md`. Use `rules.md` as it is.
2. If you want the tests back: add only the test line to `rules.md` and compare on Sonnet, one change, new tasks.
3. Not tested: Opus, Windows, macOS, the 5-minute cache price on real tasks.

**Continue in a new chat:** read this file, then `scripts/fetch-sources.sh && scripts/fetch-eval-repos.sh && npm install && npm test && python3 eval/selftest.py final && python3 eval/quality.py --selftest`.
