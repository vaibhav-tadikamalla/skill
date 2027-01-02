# State

Read this first when you continue in a new chat. Branch: `product/join`. Never merge it: the owner decides.

## Done
1. Module facts checked against their branches. All agree with the mission, with one addition (see Decisions, 1).
2. Plugin `thrifty` built in `plugin/`: 36 unit and joined tests, 33 safety cases, install test (`plugin/test/install.sh`). All pass.
3. Joining tests, rounds A to G: `docs/ITERATIONS.md`. Budget used up (24 Sonnet, 60 Haiku).
4. Exam tasks, checks and pass rules written and locked: `eval/EXAM.md`, `eval/exam/LOCK.sha256`. Frozen plugin: `eval/FROZEN.md`.
5. Attacks (hostile names, settings, linked folders, 60,000 files): nothing broke.

## Next
6. Final exam, 96 runs. Rows arrive in `eval/results/exam-sonnet.jsonl` and `exam-haiku.jsonl`. To go on, run the same command again; it does only what is missing:
   `cd eval && python3 run.py --round exam-sonnet --set exam --arms plain,lean,thrifty,rivals --reps 2 --model sonnet --count 12` and `--round exam-haiku --arms plain,thrifty --model haiku`.
   Then `python3 quality.py exam-sonnet`, `python3 report.py exam-sonnet`, `python3 luck.py exam-sonnet thrifty plain`.
7. Write the results into README and STORY, then tell the owner.

## Decisions and why
1. **The model can be known.** The modules said the start hook is not told the model. That is true for `claude -p` only. In a normal window Claude Code 2.1.358 sends
   `model` at start, and the event `PostModelSwitch` tells every change. After `/clear` it is missing, so thrifty remembers it per window. Checked with real hook input.
   So the default is `auto`: Haiku gets SMALL, all others STANDARD. If the model is not given, STANDARD is used and the user is told. One command overrides it.
2. **Name:** `thrifty`. Short, says what it does.
3. **One program** (`dist/thrifty.mjs`) for all four events, so the order inside is fixed.
4. **Licence: MIT.** The reused code (tree-sitter) is MIT, so MIT fits, and it is the simplest for users. code-map's notice file missed this reused code; it is added.
5. **No subagents, and no other GitHub repositories:** this session may not read them. Test projects and the two rivals come as official releases from PyPI and npm.
   So the development tasks use release versions, not the commits the modules used.
6. **The 5-minute cache setting** is only explained, never switched on.
7. **Not in the product after the joining tests:** lean lines on Haiku, "never send code twice", the map's own four lines, and three more ideas. Each lost its test.

## Repeat the checks
```
cd plugin && npm ci --ignore-scripts && npm run check && npm run build && npm test && npm run safety
test/install.sh   # install, update, remove in an empty home
```
