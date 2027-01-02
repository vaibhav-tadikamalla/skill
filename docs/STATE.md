# State

Read this first when you continue in a new chat. Branch: `product/join`. Never merge it: the owner decides.

## Done
1. Module facts checked against their branches. All agree with the mission, with one addition (see Decisions, 1).
2. Plugin `thrifty` built in `plugin/`: 36 unit and joined tests, 33 safety cases, install test (`plugin/test/install.sh`). All pass.
3. Joining tests, rounds A to G: `docs/ITERATIONS.md`. Budget used up (24 Sonnet, 60 Haiku).
4. Exam tasks, checks and pass rules written and locked: `eval/EXAM.md`, `eval/exam/LOCK.sha256`. Frozen plugin: `eval/FROZEN.md`.
5. Attacks (hostile names, settings, linked folders, 60,000 files): nothing broke.

6. Final exam, 96 of 96 runs: `eval/results/EXAM-REPORT.md`. Three rules passed, rule 3 failed by $0.003, so lean-output alone is the default on Sonnet.
7. README, STORY, TRY-IT, `eval/setup.sh` (rebuilds the whole test bench; checked against the one that was used).

## Next
The owner decides about the merge of pull request 6. Ideas: harder tasks, long chats, Opus, real users.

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
