# code-map

A Claude Code plugin. When you send a request, it looks up the code you are talking about and tells Claude where it
is and who uses it, so Claude searches less. Works for TypeScript, JavaScript and Python in git projects.

Whether it lowers cost is being measured: see [docs/ITERATIONS.md](docs/ITERATIONS.md) for the current numbers.

## Install

Needs Node 22.13 or newer and git. Nothing to build.

```
claude --plugin-dir /path/to/modules/code-map
```

## What it does

- Before each request it checks which files changed and re-reads only those, so answers are never out of date.
- It adds up to about 1,250 tokens to your request: definitions, the lines that use them, and what it is not sure about.
- In projects with fewer than 60 source files it stays silent.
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

`npm ci --ignore-scripts`, `npm run check`, `npm run build`, `npm test`. The measuring tools are in `eval/`.
