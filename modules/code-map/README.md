# code-map

A Claude Code plugin. When you send a request, it looks up the code you are talking about and gives Claude that code
and the places that use it, so Claude searches less. Works for TypeScript, JavaScript and Python in git projects.

**Use it in large projects.** In projects of about 2,600 files and more, tasks cost 25% less (90% range 15% to 32%, Haiku,
22 runs). A second exam on Sonnet in two other large projects gave 25% too, and it was faster (20 runs).
At 430 files and below no gain is proven. It does not finish more tasks.
All numbers and limits: [docs/RESULT.md](docs/RESULT.md).

## Install

Needs Node 22.13 or newer and git. Nothing to build.

```
claude --plugin-dir /path/to/modules/code-map
```

## What it does

- Before each request it checks which files changed and re-reads only those, so each answer is current when it is given.
- It adds 1,500 to 2,600 tokens to a request about code (at most about 4,300): the code, who uses it, and what it is not sure about.
- It adds one short note, 156 tokens, at the start of a session.
- In projects with fewer than 400 source files it stays silent. Change this with `CODE_MAP_MIN_FILES`.
- It uses no network and writes nothing in your project. Its index is in the plugin's data folder.

## Ask it yourself

```
node dist/cli.mjs ask "rename parseBody"
```

## Turn it off

Set `CODE_MAP=off`, or run `/plugin` and disable it.

## When something looks wrong

It never stops your work: on any error it says nothing. The reason is in `log.jsonl` in the plugin's data folder
(`~/.claude/plugins/data/...`), for example `off` (small project), `not ready` (first index still being built) or
`error`.

## Develop

`npm ci --ignore-scripts`, `npm run check`, `npm run build`, `npm test`, `node eval/safety.mjs`. The measuring tools are in `eval/`.
