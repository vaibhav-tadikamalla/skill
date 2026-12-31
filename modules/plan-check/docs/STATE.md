# State

**Blocked:** pushing to GitHub is refused (403, the Claude GitHub App has no write access). Commits exist only in the session and in the backup bundle sent in chat. No pull request yet.

**Done:** comparison, design, first version, 12 locked tasks, runner, rounds 1 to 5 (`ITERATIONS.md`). Round 6 started with the round 5 brief plus a narrower "tiny fix".

**Best result so far:** round 4 finished 15/16 (plain 6/8) but cost about +17%. Round 5 cost only +2% but finished 12/16 (plain 11/16). No single version has met both targets yet.

**Next:** read round 6. If one version holds both targets, freeze it, repeat it, then do the exam (4 tasks, Sonnet, once).

**Open problems**
- The gate has not yet caught a real fake finish, because Claude never faked one in the tasks.
- `late-fee` sends the owner's answer only if Claude's text has a question mark. Some runs listed open points without one. It is locked, and the same for all sides.
- Exam tasks not run.

**Continue with**

    cd modules/plan-check && ./scripts/fetch-sources.sh && npm install && npm test
    cd eval && node run.mjs --round r6 --arms plain:2,module:3 --jobs 4 && node report.mjs r6
