# State

Updated 2027-01-01, after the final round. **The module is now one sentence. Verdict: OPTIONAL.** Numbers: `RESULT.md`. For the joining chat: `JOIN.md`.

- **Done:** step 1 of the final round (round 23, 48 chats). One sentence 0/8, version 1 0/8, built-in memory 2/8. By the rule fixed before running, one sentence
  is shipped and the round stopped. Steps 2 to 8 were not done.
- **Version 1** is commit `fa58e2c`. The tag `memory-v1` exists only in the session that made it: GitHub refused the tag (error 403), branches work.
- **Exams 1 and 2** are opened and count as practice now. A next exam needs new locked tasks.
- **Open problems:**
  - Whether the sentence beats built-in memory on Sonnet is not proven (p = 0.47).
  - Its cost on tasks without memory was hardly measured.
  - On Haiku it is clearly worse than version 1.

Continue with:

```bash
git fetch origin module/memory && git checkout module/memory
cd modules/memory && npm install && npm test
node eval/report.ts r23
node eval/run.ts --round r24 --arms builtin,module --only exam2-none,exam-unrelated,plain-bug --model sonnet --crowd --reps 3 --max 12 --dry
```
