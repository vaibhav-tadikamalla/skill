# Joining the bundle

**Do not join this module.** Verdict: DROP. Reasons and numbers: `docs/RESULT.md`.

## For the person who builds the bundle
- Leave out `modules/live-docs/hooks/hooks.json`, `dist/` and `notes/`. Nothing else needs them.
- No other module depends on live-docs. Without it, no module uses the PostToolUse event (read from the branches on 2026-12-31).
- It adds 0 always-on tokens, so leaving it out saves no tokens. It saves the work of keeping notes up to date.

## What is worth keeping
- **The way of testing** (`eval/upgrade.mjs`): each task is proven without a model. Old code passes on the old version, the same code breaks on the
  new one while its own tests stay green, and a right answer passes.
- **Check the need first.** 24 runs with plain Claude showed that the upgrade helper was not worth building.
- Stop and continue: a round that hits the usage limit goes on with the same command.

## When to look again
Only if a real case shows that plain Claude loses something in an upgrade. Two places were not tested: large projects, and work where Claude cannot
run code. Run the need check there first. If plain Claude passes 85% or more, stop again.
