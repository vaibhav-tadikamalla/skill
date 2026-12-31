# plan-check

A Claude Code plugin that fits planning to the size of the task and stops "done" claims that have no proof.

**What you notice**
- Small fixes: nothing.
- Bigger work: Claude lists what must be true when it is done, and asks at most three questions, only when the answer matters.
- When Claude wants to finish, a short check looks at what really happened: was anything run after the last change, do the tests pass, was a test weakened, does new code hide an error. If something is wrong, Claude is told once and continues. After two reminders it stops, and you see what is still open.
- Web pages: one command opens a local page in your own Chrome and lists what is broken.

**Install.** You need Node 22 or newer. From a copy of this repository:

    claude --plugin-dir /path/to/modules/plan-check

**Switch off:** set `PLAN_CHECK=off`, or start Claude without the plugin. `PLAN_CHECK=brief-only` and `PLAN_CHECK=gate-only` keep one half.

**If something seems wrong:** set `PLAN_CHECK_DEBUG=1` and start Claude with `--debug`. When a hook fails it stays silent and Claude works as usual.

**Limits.** The check reads the session log and `git diff`. It never runs your project. It cannot know whether results are correct, only whether they were tested. The page check clicks buttons, so it opens local pages only.

**Develop:** `npm install && npm test`. Commit `dist/`. Measuring: see `eval/TARGET.md`.
