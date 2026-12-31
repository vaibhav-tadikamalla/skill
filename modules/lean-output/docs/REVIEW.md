# Review before milestone 1

**Forward deployed engineer.** Installed into an empty Claude Code config with the two README commands; it validates and lists as enabled. Setup and its undo are tested, including linked, broken and missing settings files. Not tested: Windows, macOS, a large real project.

**ML engineer.** Same model, effort, tasks and clean environment on all sides; order mixed; private `/tmp` for each run. Tasks and checks were locked by hash before the first measured run. The rules contain no task name or answer, but they were tuned while reading development runs, so the locked tasks are the fair test: one run each, small sample. Ponytail was compared through its rule text only (its own scripts were not run), 8 runs on Haiku: +4.9%, unclear. The other four tools were not run.

**User.** Replies are shorter. Task d8 checks that a requested explanation is still long enough. Open risk: rules saying "no further checks" could hide a mistake; round 3 showed this once, and v4 fixed that wording (no failure in 100 runs since with v4).

**Security.** Command output is copied, never run or followed. Session ids are checked before they become a path. Saved output is readable only by the user (0600), inside Claude Code's own folder. Hostile long lines are tested for speed. No network.
Known gap: the rules make Claude write logs to `/tmp`. On a shared computer other users may be able to read those logs.
