# lean-output

A Claude Code plugin that finishes the same coding work for less. Needs Node 22 and Claude Code. No account, no network, no GPU.

## Install (from a clone of this repo)

    claude plugin marketplace add ./modules/lean-output
    claude plugin install lean-output@lean-output

That is all you need. Optional: `/lean-output:setup on` inside Claude Code shortens the skill list that every session starts with (limit 400 characters per skill).
On real work it gave no clear extra saving, and Claude then no longer starts some skills by itself. `/lean-output:setup off` puts the old value back.

## What it does

1. Adds a short, fixed set of working rules (`rules.md`, about 430 tokens): few requests, small complete changes, short replies, full answers when you ask for an explanation.
2. Optional setup, see above.

## Measured

`claude -p`, fresh folder each run, same model and tasks, hidden checks run code. Cost is the list price Claude Code reports. Ranges are 90%.

| What | Limit used | Cost | Passed |
|---|---|---|---|
| **Final exam**, real work in 2 new public projects, Sonnet, 5 tasks, rules + setting against plain | **400 (shipped)** | **-40.2%** (-42.5 to -37.5) | 8/10 and 8/10 (the misses are a fault in our check) |
| Earlier real work, Sonnet, 5 tasks in 2 other projects | 400 (shipped) | -34.9% (-38.4 to -31.2) | 10/10 and 10/10 |
| Earlier real work, the rules' own part | 400 on both sides | -33.0% (-36.1 to -29.7) | 10/10 and 10/10 |
| Earlier real work, the setting's own part | 400 | -2.9% (-7.6 to +2.1, no clear difference) | 10/10 and 10/10 |
| Small tasks, Haiku, rules only | none | -8.6% (-12.8 to -4.0) | 32/32 and 48/48 |
| Small tasks, Haiku, rules + setting | 150 (old, no longer shipped) | -20.5% (-24.0 to -16.6) | 48/48 and 72/72 |
| Small tasks, Sonnet, rules + setting | 150 (old, no longer shipped) | -23.9% (-28.2 to -18.8) | 16/16 and 16/16 |

**The price:** Claude's tests caught fewer planted faults (52 of 66, plain 59) and its final replies said less about choices and limits. Small tasks with 400 and Opus are not tested.
Full numbers: `docs/RESULT.md`.

## Switch off

`LEAN_OUTPUT=off` stops the rules; `/lean-output:setup off` undoes the setting. Or `claude plugin disable lean-output@lean-output`.
If the hook fails for any reason, it prints nothing and Claude carries on as usual.

Joining with other modules: `docs/JOIN.md`. Details: `docs/DESIGN.md`, `docs/ITERATIONS.md`, `docs/COMPARISON.md`, `docs/REVIEW.md`. Tests: `npm install && npm test`.
