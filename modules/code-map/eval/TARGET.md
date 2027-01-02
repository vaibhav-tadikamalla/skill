# Target, fixed before the first measured run

Written before any measured run. Do not edit to improve a result.

**Goal:** at least 20% lower total cost per finished task than plain Claude Code on the medium and large projects,
with no drop in tasks passed, and no extra cost on the small project.

- **Cost** is `total_cost_usd` from the run, everything included. **Cost per finished task** is the summed cost
  of all runs of an arm divided by the number that passed.
- **Medium and large**: every task except those marked `small`.
- **No drop**: the module passes at least as many runs as plain, on the same tasks and repeats.
- **No extra cost on small**: the module's mean is within 5% of plain, or the difference could be luck.
- **Could be luck**: the 90% interval for the cost ratio, from resampling runs within each task, includes 1.
  Then the result is written as "no clear difference".
- A result counts only when it also holds in a second round of runs.

**Arms:** `plain` Claude Code; `codegraph` (built from the pinned source, its MCP server and its prompt hook, telemetry
off, index built beforehand); `codemap` (index built beforehand). Index time is recorded apart from run time.

**Same for all arms:** model, effort (medium), prompt, fresh copy of the project, empty settings folder, clean
environment, no web access, no subagents, shuffled order.

**Development tasks** are in `dev/`, 8 of them. **Exam tasks** are in `exam/`, 4 of them, on projects or areas
not used in development. They are run once, at a milestone, with Sonnet. Their checks are tested on reference
solutions when written, but no module output for them is looked at before the exam.

**Known limits:** the same person wrote the tasks and the module. The projects are public, so the model may
remember parts of them, which makes plain Claude look better than on private code. Without subagents, plain
Claude cannot hand a search to an Explore agent.
