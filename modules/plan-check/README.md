# plan-check

A Claude Code plugin that fits planning to the size of the task and tells Claude to prove the result before it says "done".

**What you notice**
- Small fixes: nothing.
- Bigger work: Claude lists what must be true when it is done, and asks at most three questions, only when the answer matters.
- Web pages: one command opens a local page in your own Chrome and lists what is broken.

**Install.** You need Node 22 or newer. From a copy of this repository:

    claude --plugin-dir /path/to/modules/plan-check

**Switch off:** set `PLAN_CHECK=off`, or start Claude without the plugin.

**If something seems wrong:** start Claude with `--debug` to see the hook. When it fails it stays silent and Claude works as usual.

**For which model?** It clearly helps Haiku. On Sonnet a gain is not proven, so you can leave it off there. Opus is not tested.

**Limits.** The brief is advice, nothing enforces it. The page check clicks buttons, so it opens local pages only. Measured results: `docs/RESULT.md`.

**Develop:** `npm install && npm test`. Commit `dist/`. Measuring: see `eval/TARGET.md`.
