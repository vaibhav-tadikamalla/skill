# State

Read this first when you continue in a new chat. Branch: `product/join`. Never merge it: the owner decides.

## Done
1. Module facts checked against their branches. All agree with the mission, with one addition (see Decisions, 1).
2. Plugin `thrifty` built in `plugin/`: 36 unit and joined tests, 33 safety cases, all pass.

## Next
3. Joining tests (section 4 of the mission): at most 60 Haiku and 24 Sonnet runs. Plan in `eval/DEV.md`, results in `docs/ITERATIONS.md`.
4. Final exam, 96 runs. 5. Attack it. 6. README, STORY, TRY-IT.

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

## Repeat the checks
```
cd plugin && npm ci --ignore-scripts && npm run check && npm run build && npm test && npm run safety
```
