# live-docs

Claude learned your libraries at an older version. live-docs watches the code Claude writes and, only when that code
behaves differently in the version **you have installed**, adds one short note so Claude can correct it.

> **Optional.** In our tests (72 runs on Haiku) plain Claude Code passed every task without it, so most people do not need it.
> It may help where Claude cannot run its code, but that is not tested. See `docs/RESULT.md`.

- **Silent otherwise.** No text is added to chats that do not need it.
- **Exact version.** Read from the installed package or the lock file. If the version is not known exactly, it stays silent.
- **Proven notes.** Every note ships with a small program that was run on the old and the new version.
- **Offline.** The hook never uses the network and never runs project code.

Known libraries: polars 2, pandas 3, python-dateutil 3 and 4, js-yaml 5, commander 15, bignumber.js 10 and 11, hono 5.
For any other library it does nothing.

## Use
Needs Node 22 or newer on your PATH. Try it without installing: `claude --plugin-dir modules/live-docs`

| Want | Do |
|---|---|
| See what it sees in your project | `node modules/live-docs/dist/live-docs.mjs status` |
| Read all known changes of a library | `node modules/live-docs/dist/live-docs.mjs show polars` |
| Switch it off | `LIVE_DOCS=off claude`, or `/plugin` and disable it |
| Find out why it was quiet | set `LIVE_DOCS_DEBUG=1`, or run `claude --debug hooks` |

If anything fails, it prints nothing and Claude carries on.

## Develop
`npm install`, `npm test`, `npm run verify-notes` (installs old and new library versions in temporary folders).
Design: `docs/DESIGN.md`. Results: `docs/RESULT.md` and `docs/ITERATIONS.md`. Evaluation rules: `eval/README.md`.
