# memory

Tell Claude once. When you correct it ("no, here we do it this way"), it writes one short note. In a later chat the note comes back,
but only if your request is about the same thing. Otherwise nothing is loaded.

**Status: in development.** It helps clearly on our own tasks with a small model. With a larger model the gain is smaller, and a separate exam did not
confirm it. With more than 5 notes it sometimes fails to find the right one. Numbers: `docs/STATE.md`.

## Install

Needs Node 22.13 or newer. From a copy of this repository:

```bash
claude --plugin-dir modules/memory
```

Installing it for good through a marketplace comes when the five parts are joined.

## Use

Just work. After a correction, the last line of Claude's answer is `Memory: ...` and you see `memory: saved note #1`.

| Command | What it does |
|---|---|
| `/memory:notes` | List the notes of this project |
| `/memory:notes show 1` | The note, your own words, date, and when it is shown |
| `/memory:notes edit 1 new text` | Change it. The old text stays in the history |
| `/memory:notes forget 1` | Really delete it, with its older versions |
| `/memory:notes history` | All notes, also the replaced ones |
| `/memory:notes off` / `on` | Stop and start in all projects |

These commands never reach the model, so they cost nothing. Claude Code prints "blocked by hook" above the answer. That is normal.

## Good to know

- Your notes are in `~/.claude/memory-notes/memory.db`, on your computer only. Removing the plugin keeps them. Delete that folder to remove everything.
- Keys, tokens, passwords, emails and +country phone numbers are cut out before saving. No filter is perfect: do not paste secrets.
- It never stops your work. If something fails, it does nothing and writes a line to `~/.claude/memory-notes/log.jsonl`.
- To switch it off for one start: `MEMORY_PLUGIN_OFF=1 claude`.

## Develop

```bash
npm install && npm test        # types, build, tests
./scripts/fetch-sources.sh     # the five projects we studied
```

Commit `dist/hook.mjs` after each change, so users need no build.
