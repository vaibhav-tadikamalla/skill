# memory

One sentence at the start of each chat. It tells Claude to save your corrections, decisions and project facts to Claude Code's own memory, without being asked.

**Status: optional.** On Sonnet it repeated 0 of 8 mistakes, Claude Code alone 2 of 8. That can still be luck. Numbers: `docs/RESULT.md`.

## Install

From a copy of this repository:

```bash
claude --plugin-dir modules/memory
```

## Use

Just work. After a correction, Claude saves a short note. `/memory` in Claude Code shows the notes. You can edit or delete them there.

## Good to know

- It costs about 62 tokens per chat. Claude Code's own memory list comes on top, as always.
- It needs Claude Code's built-in memory to be on.
- It does not clean what Claude saves. Do not paste secrets.
- To switch it off: `/plugin`, or start without it.
- Used version 1? Your old notes are still in `~/.claude/memory-notes`. This version does not read them.

## Develop

```bash
npm install && npm test
```
