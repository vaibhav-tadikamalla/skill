# State

Updated 2026-12-31, after milestone 1.

- **Done:** comparison, design, module with 33 tests, 12 tasks with tested checks, rounds 1 to 20, the exam once. Checked: 1,000 notes, a 2 MB prompt, 20 chats at once,
  Node 18, 20 and 22.12 (it does nothing there and logs why), a hostile file (saved nothing in 8 of 8 chats).
- **Milestone 1 result: not finished.** Target met on the development tasks, not confirmed by the exam.
- **Repeated mistakes:**
  - Sonnet, development tasks (rounds 17 to 20): module 0/24, built-in memory 6/24 (p = 0.022). All 6 come from two of six tasks.
  - Sonnet, exam, one run each: module 1/3, built-in memory 0/3, one sentence 0/3.
  - Haiku, 20 older notes (rounds 8 to 16, small changes between them): module 7/42, one sentence 11/24, built-in memory 5/6.
  - Haiku, new project: module 0/12, one sentence 6/12 (rounds 6 and 7). Built-in memory 12/12 (rounds 1 and 4).
- **Extra cost without need for memory (Haiku, round 12):** +1.6%, range -2.4% to +5.8%.
- **Exam 1:** used once, see above. **Exam 2:** written before the next change, not opened.
- **Next:** word search is the weak point. Four of the module's 7 mistakes in Haiku rounds with 20 notes were notes saved and never shown, and the exam miss is the same.
  Round 21: show all notes as a short list up to a fixed budget (try about 20 notes), and search only above that. Measure the extra cost again (`--crowd --both`),
  because this gives up part of "load almost nothing". Also test 60 or more notes.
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
node eval/run.ts --round r21 --arms builtin,module --crowd --dry
```
