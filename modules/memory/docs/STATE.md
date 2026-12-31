# State

Updated 2026-12-31, before round 1.

- **Done:** comparison, design, first version with tests, one real two-chat try, 12 tasks with tested checks, runner.
- **Next:** round 1 (builtin against module, Haiku, 32 chats), then the challenger `oneline`.
- **Best result so far:** none measured.
- **Exam:** closed. Never run.
- **Open problems:**
  - GitHub refuses the push: the Claude GitHub App needs access to this repository. Work is only in this session until that is fixed.
  - hippo-memory is not measured, see `eval/README.md`.

Continue with:

```bash
git fetch origin module/memory && git checkout module/memory
cd modules/memory && npm install && npm test
node eval/run.ts --round r1 --arms builtin,module && node eval/report.ts r1
```
