# State

**Finished.** Verdict: OPTIONAL, leave it out of the default set. See RESULT.md.

**Result:** round 1 and round 2 on Haiku, 72 runs: plain 36/36, live-docs 36/36. The target is not reached. Plain passed more than 90%, so the owner's rule said stop.

**If someone picks this up again**
- Test live-docs where Claude cannot run code (`--noshell`). Only there did plain Claude fail (2 of 5 passed).
- The 4 locked tasks are still unseen by any model.
- Notes need new proofs when a library changes: `npm run verify-notes`.

**Start with**
```
cd modules/live-docs && npm install && npm test
node eval/run.mjs report --round r1,r2
```
