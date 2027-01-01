# How we measure

**Target, fixed before the first measured run:** repeated mistakes cut by at least half compared with Claude Code's built-in
memory, at no more than 5% extra cost on tasks that need no memory.

- 8 tasks for development (`tasks/`), 4 for the final exam (`exam/`). Tasks, checks and target do not change after the first run.
- A *repeated mistake* is a failed hidden check on a task of kind `needs` or `changed`: 6 of the 8 tasks.
- Built-in memory is **on for every side**. The module is tested on top of it, as a user would have it.
- The project is put back to its first state before each chat, so the code itself gives no hint of the earlier correction.
- Each task run has its own empty folder and its own empty Claude settings. No personal skills, plugins or email.
- One *run* is one chat (one `claude` process). At most 40 per round.
- Rounds of the same version are counted together. We call a difference real only if Fisher's exact test gives p < 0.05. Otherwise: "no clear difference".
- Cost on tasks without memory jumps around by itself more than 5%. So we report the measured mean **and** the extra tokens in the first request.

Known limits: small projects, one language, corrections in clear English, a note is reused after minutes and not weeks, and the same person wrote the tasks and the module.

```bash
node eval/run.ts --round r1 --arms builtin,module --dry   # how many chats
node eval/run.ts --round r1 --arms builtin,module
node eval/report.ts r1
```

Approach A from DESIGN.md, one sentence, ran as the side `oneline` up to round 23. It is the shipped module now, so the side `module` means version 1 in
rows up to round 23 and the sentence from then on. To run version 1 again, use commit `fa58e2c`.

**hippo-memory** was measured once (round 22), after the user allowed its hooks for this. It ran in a closed room: `arms/hippo.ts` says how. The build and the
download were deleted afterwards. Limits: one run per task, compiled from source, no embeddings, scripted chats.

`exam/` and `exam2/` were each opened once and are used up. `recount.ts` counts again from the raw logs. Rows go to `runs/` (not in git) while a round
runs, and to `results/` when nothing is missing. The same command again runs only what is missing.
