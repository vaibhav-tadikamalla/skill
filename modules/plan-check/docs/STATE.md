# State

**Finished.** Final improvement round done. Verdict and numbers: `RESULT.md`. All rounds: `ITERATIONS.md`. For the joining chat: `JOIN.md`. Pull request #4 (draft).

- Shipped: version 0.1.0, the same code as commit f7559ca. For small models only.
- New short version (commit 13daef7, text `eval/variants/d.txt`): 16/16 on the Sonnet exam against 14/16 for plain, but it missed two of the three pass rules. Not shipped.
- The exam tasks in `eval/final/` are used up. Another exam needs new ones.

**Next, if someone continues**
1. New short version against 0.1.0 on Haiku, several runs per task. This decides which one to ship.
2. Measure together with lean-output's short rule set (`JOIN.md`).

**Check that it works**

    cd modules/plan-check && npm install && npm test
    cd eval && node ranges.mjs r8 r9 && node ranges.mjs x1 x2 && node ranges.mjs x1 x2 --closed
    node ranges.mjs x-first          # tokens of the first answer only
