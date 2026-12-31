# Target and rules, fixed before the first measured run

**Target:** compared with plain Claude Code on the same tasks and model,
1. at least 10 percentage points more tasks truly finished (every hidden check passes),
2. at most 10% higher total cost,
3. no extra cost on tiny fixes. Noise allowance: the average cost of the tiny task may differ by up to 5%.

**Rules**
- 8 development tasks in `tasks/`. 4 exam tasks in `locked/`: run only at a milestone, once, with Sonnet.
- A run passes only if every check of the task passes. Code decides, never a model.
- Same model, same tools, fresh copy of the project, mixed order, own settings and other plugins left out.
- A difference counts only if it holds over repeated runs. I report a two-sided Fisher exact test on pass/fail over all runs. Above p = 0.05 the text says "no clear difference".
- At most 40 runs per round.
- `LOCK.json` holds a fingerprint of every task file. The runner refuses to start when a task was changed.

**When Claude asks something.** A real person would answer, so all sides get the same treatment:
- `late-fee` has one fixed answer, sent only if Claude asked about the fee.
- If Claude stops with a question and has changed nothing, it gets: "Yes, go ahead with what you recommend. No more questions please." At most twice.

**Known weak points**
- The same author wrote the module, the tasks and the exam tasks. The exam is "locked", but not unseen by the author.
- 8 small tasks do not stand for all real work.
- Superpowers is loaded from its skill files. Its own start hook is not run. A replacement prints the same intro text, because no script from the downloaded projects may run here.
