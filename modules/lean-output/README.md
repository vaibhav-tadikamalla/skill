# lean-output

A Claude Code plugin that finishes the same coding work for less. Needs Node 22 and Claude Code. No account, no network, no GPU.

## Install (from a clone of this repo)

    claude plugin marketplace add ./modules/lean-output
    claude plugin install lean-output@lean-output

Then, once, inside Claude Code: `/lean-output:setup on`. This shortens the skill list that every session starts with.
All skills still work, but Claude may choose one by itself less often. `/lean-output:setup off` puts the old value back.

## What it does

1. Adds a short, fixed set of working rules (`rules.md`, about 430 tokens): few requests, small complete changes, short replies, full answers when you ask for an explanation.
2. Trims long repetitive output of successful commands. Errors, warnings, rare lines, paths with line numbers and odd values stay. The full text is saved in the session's own folder, and Claude gets its path.
3. Optional setup, see above.

## Measured

`claude -p`, fresh folder each run, same model and tasks, checks run code. Cost is the list price Claude Code reports.

| Runs | Cost against plain Claude Code | Passed |
|---|---|---|
| Haiku, 8 tasks, 48 runs against 72 plain | **-20.5%** (90% interval -24.0 to -16.6) | 48/48 and 72/72 |
| Sonnet, same 8 tasks, 16 against 16 | **-23.9%** (-28.2 to -18.8) | 16/16 and 16/16 |
| Sonnet, 4 locked tasks, 4 against 4 | **-24.7%** (one run each, only a hint) | 4/4 and 4/4 |

All of these are **with** the setup step. Rules alone on Haiku: -8.6% (-12.8 to -4.0). The setup setting alone: -7.5% (-16.5 to +2.0, unclear).

**Limits.** The tasks are small (3 to 8 requests). The setup saving is a fixed amount per session, so in long sessions its share is smaller. Long sessions, Opus and real projects are not tested.
The trimming hook did not fire in any run of the final version, so it has no measured benefit.

## Switch off

`LEAN_OUTPUT=off` stops everything, `LEAN_OUTPUT=rules` stops only the trimming. Or `claude plugin disable lean-output@lean-output`.
If a hook fails for any reason, it prints nothing and Claude carries on as usual.

Details: `docs/DESIGN.md`, `docs/ITERATIONS.md`, `docs/COMPARISON.md`, `docs/REVIEW.md`. Tests: `npm install && npm test`.
