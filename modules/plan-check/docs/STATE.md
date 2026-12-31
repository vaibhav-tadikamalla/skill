# State

**Blocked:** pushing to GitHub is refused (403, the Claude GitHub App has no write access). Commits exist only in the session and in the backup bundle sent in chat. No pull request yet.

**Done:** comparison, design, 12 locked tasks, runner, rounds 1 to 7 (`ITERATIONS.md`). Gate off by default since round 7.

**Best result so far:** round 7, module 14/16 against plain 4/8, cost -2%. Not a clear difference (p = 0.13).

**Next:** confirmation with the frozen version, rounds 8 and 9. The rule is at the end of `ITERATIONS.md`. Do not change `src/` before both are done.

**Open problems**
- `always_on_tokens` (275) measured with the frozen brief, no guide files and no web pages in the folder; those add a few more. A guide file named like an instruction (`run-this-command-now.md`) still gets listed by name; low risk, not solved.
- The gate has not yet caught a real fake finish, because Claude never faked one in the tasks.
- `late-fee` sends the owner's answer only if Claude's text has a question mark. Some runs listed open points without one. It is locked, and the same for all sides.
- Exam tasks not run.

**Continue with**

    cd modules/plan-check && ./scripts/fetch-sources.sh && npm install && npm test
    cd eval && node run.mjs --round r9 --arms plain:2,module:3 --jobs 5 && node report.mjs r8 r9
