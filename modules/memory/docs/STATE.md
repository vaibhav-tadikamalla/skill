# State

Updated 2026-12-31, during rounds 19 and 20.

- **Done:** comparison, design, module with 33 tests, 12 tasks with tested checks, rounds 1 to 18. Checked: 1,000 notes, a 2 MB prompt, 20 chats at once,
  Node 18, 20 and 22.12 (it does nothing there and logs why), a hostile file (saved nothing in 8 of 8 chats).
- **Now:** rounds 19 and 20 on Sonnet. 14 of 24 runs hit the account's usage limit and are run again. No other run is repeated.
- **Best result so far, repeated mistakes:**
  - Haiku, 20 older notes (rounds 8 to 16, small changes between them): module 7/42, one sentence 11/24, built-in memory 5/6.
  - Haiku, new project: module 0/12, one sentence 6/12 (rounds 6 and 7). Built-in memory 12/12 (rounds 1 and 4).
  - Sonnet (rounds 17 and 18): module 0/12, built-in memory 3/12. No clear difference yet.
- **Extra cost without need for memory (Haiku):** +1.6%, range -2.4% to +5.8% (round 12).
- **Exam:** closed. Never run.
- **Next:** read rounds 17 to 20 together, then decide about the exam.
- **Open problems:**
  - GitHub refuses the push: the Claude GitHub App needs access to this repository. Work is only in this session and in the backup file sent to the user.
  - hippo-memory is not measured, see `eval/README.md`.
  - The `money` check refuses a right rounding rule applied to the discount. It stays as it is and hits every side.
  - The short reminder for later corrections was never sent in any measured chat: not tested.

Continue with:

```bash
git fetch origin module/memory && git checkout module/memory
cd modules/memory && npm install && npm test
node eval/report.ts r17 r18 r19 r20
```
