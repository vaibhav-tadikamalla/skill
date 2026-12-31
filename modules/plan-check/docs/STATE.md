# State

**Blocked:** pushing to GitHub is refused (403, the Claude GitHub App has no write access). Commits exist only in the session and in the backup bundle sent in chat. No pull request yet.

**Done:** comparison, design, first version, 12 locked tasks, runner, rounds 1 and 2 (`ITERATIONS.md`).

**Best result so far:** round 2, module 13/15 finished against plain 8/15, cost +24%. Not a clear difference yet (p = 0.11). Cost target (+10%) missed.

**Next:** round 3 tests `webcheck --run`. After it: does the gate earn its place? In rounds 1 and 2 it helped once in 10 times.

**Open problems**
- The gate has not yet caught a real fake finish, because Claude never faked one in the tasks.
- `late-fee` sends the owner's answer only if Claude's text has a question mark. Some runs listed open points without one. It is locked, and the same for all sides.
- Exam tasks not run.

**Continue with**

    cd modules/plan-check && ./scripts/fetch-sources.sh && npm install && npm test
    cd eval && node run.mjs --round r3 --arms plain:1,module:2 --jobs 3 && node report.mjs r3
