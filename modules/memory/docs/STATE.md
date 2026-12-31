# State

Updated 2026-12-31, after milestone 2. **Verdict: OPTIONAL.** All numbers with ranges are in `RESULT.md`, each round is in `ITERATIONS.md`.

- **Done:** module frozen at `52a654a`, 39 passing tests, 18 tasks with tested checks, rounds 1 to 22, two exams, draft pull request 3.
- **Exam 2** (final version, Sonnet): module 0/10, built-in memory 3/10. No clear difference.
- **Exam 1** (older version, Sonnet): module 1/3, built-in memory 0/3.
- **Practice, Sonnet** (older version, recounted from raw logs): module 0/24, built-in memory 6/24 (p = 0.022).
- **Practice, Haiku, 20 notes** (final list): module 0/6, built-in 5/6, one sentence 4/6, hippo 4/6.
- **Both exams are used up.** A next exam needs new locked tasks, written before the next change.
- **Open problems, most useful first:**
  - One sentence was hardly tested on Sonnet. If it does as well there, ship it instead.
  - The cost of the list on top of a full built-in memory is not measured.
  - Above about 30 notes, word search decides again, and it can miss.
  - Only the first answer of a turn is read. If another Stop hook makes Claude go on, a later `Memory:` line is lost.
  - The `money` check refuses a right rounding rule applied to the discount. It stays as it is and hits every side.
  - Not tested: the reminder for later corrections, a real compacted chat, all five modules together.

Continue with:

```bash
git fetch origin module/memory && git checkout module/memory
cd modules/memory && npm install && npm test
node eval/report.ts r21 e2
node eval/run.ts --round r23 --arms builtin,oneline,module --model sonnet --only api-moved,money,options --crowd --dry
```
