# State

**Done:** rounds 1 to 9. The written rule passed on rounds 8 and 9 (`ITERATIONS.md`). Exam on Sonnet: a tie, 3/4 each. Pull request #4 (draft).

**Now:** testing the finish gate, plan and rule in `eval/GATE-TEST.md`.

**Next:** keep or delete the gate by that rule, then `docs/RESULT.md`.

**Open problems**
- `always_on_tokens` (275) measured with the frozen brief, no guide files and no web pages in the folder; those add a few more. A guide file named like an instruction (`run-this-command-now.md`) still gets listed by name; low risk, not solved.
- The gate has not yet caught a real fake finish, because Claude never faked one in the tasks.
- `late-fee` sends the owner's answer only if Claude's text has a question mark. Some runs listed open points without one. It is locked, and the same for all sides.

**Continue with** (runs only what is missing; repeat until it says complete)

    cd modules/plan-check && npm install && npm test
    cd eval && node run.mjs --set gate --round gate --arms module:3,full:3 --jobs 4 --batch 12
