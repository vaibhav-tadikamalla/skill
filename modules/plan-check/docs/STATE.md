# State

**Finished.** Verdict and numbers: `RESULT.md`. All rounds: `ITERATIONS.md`. Pull request #4 (draft).

- Rounds 8 and 9 passed the written rule (Haiku).
- Exam on Sonnet: a tie, 3/4 each. The exam is used up; new tasks are needed for another one.
- Finish gate tested and deleted (`eval/GATE-TEST.md`).

**Next, if someone continues**
1. Measure together with lean-output: their rules contradict in part (`RESULT.md`).
2. Repeat on Sonnet with new tasks.

**Open problems:** see the last section of `RESULT.md`. Also: `late-fee` sends the owner's answer only if Claude's text has a question mark; it is locked, and the same for all sides.

**Check that it works**

    cd modules/plan-check && npm install && npm test
    cd eval && node report.mjs r8 r9 && node ranges.mjs r8 r9
