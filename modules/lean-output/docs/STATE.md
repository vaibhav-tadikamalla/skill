# State (2027-01-01)

- **Done:** v0.2: rules v4, optional setup with limit 400, trimming hook deleted. Real-work round w2 finished, skill test finished, `RESULT.md` and `JOIN.md` written. Draft pull request: #1.
- **Shipped version, limit 400, real work, Sonnet:** -34.9% [-38.4, -31.2] against plain, 10/10 on all sides. Rules' part -33.0%. Setting's part -2.9% [-7.6, +2.1]: no clear difference.
- **Start-up tokens:** rules only +428 (Haiku). Rules + setting 400: 701 fewer than plain. (1,477 fewer was for the old 150.)
- **Old numbers with limit 150, no longer shipped:** Haiku -20.5%, Sonnet -23.9% on small tasks. Round w1 (150, 19 runs) was stopped and is only a hint.
- The old exam tasks are used up. The five real tasks are now used too: a next claim needs new tasks.

## Open problems

1. Every run passed, so the tasks cannot show a small loss of quality. An extra look hints at fewer tests and less depth (`RESULT.md`).
2. No rule was tested alone. The short set in `JOIN.md` was never run.
3. With 400 Claude no longer starts the `claude-api` skill by itself (0 of 3, normally 4 of 4).

## Next

1. In the joining chat: read `JOIN.md`, measure the short set with plan-check.
2. Use harder tasks, where plain Claude fails some, to see a loss or gain in quality.
3. Not tested: small tasks with 400, Haiku on real work, Opus, long chats, Windows, macOS.

**Continue in a new chat:** read this file, then `scripts/fetch-sources.sh && scripts/fetch-eval-repos.sh && npm install && npm test && python3 eval/selftest.py real`.
