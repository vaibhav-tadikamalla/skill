# memory

Tell Claude once. When you correct it ("no, here we do it this way"), it writes one short note. Each new chat in this project gets the list of your notes.
A project without notes gets nothing extra.

**Status: optional.** It helps clearly with a small model. With a larger model, Claude Code's own memory already keeps most corrections; the gain there is
mainly facts that change. One exam was lost, the second points to the module but is not clear. Numbers: `docs/RESULT.md`.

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

- The list costs about 35 tokens per note and stops at about 30 notes. Then the older notes that share few words with your request are left out, and
  `/memory:notes` tells you how many. Forget what you no longer need.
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
