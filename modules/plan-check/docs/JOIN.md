# For the chat that joins the modules

## When to switch it on
- **Haiku: on.** Finished tasks 56% to 88% (+31 points, 11 to 49) at the same cost, version 0.1.0.
- **Sonnet: optional.** Not proven. It saves about one message when the same fault sits in several places, for about 14% more cost in the first answer (measured with the short version below).
- **Opus:** not tested.
- The start hook is not told which model runs (Claude Code 2.1.358), so the plugin cannot switch by itself. The user can: `PLAN_CHECK=off`.

## Two texts to choose from
1. **Shipped, 0.1.0:** `dist/brief.js`, 275 to 410 tokens. All proven Haiku numbers are for this text.
2. **Short, 180 tokens, if the joined start text gets too long.** Promising, but not proven better or equal to 0.1.0:

```
- A typo, a text or one value: edit, then answer. Nothing below applies.
- Otherwise open the project's guides before you run or edit anything. Every rule in them that touches the job is part of the job.
- The same fault in other places is part of the job too: search for it and fix it now. Do not only report it.
- If the job needs a decision that only the user can make (an amount, a limit, how often), stop and ask before you edit anything, with a suggested default. Do not do the easy half, and build no placeholder.
```

**If you must cut, keep in this order** (few runs each, so a hint): same fault (4/4 with, 0/4 without), guides (6/7 with, 1/3 without), ask first (3/4 with, 2/4 without), typo line (saves cost on tiny fixes only).

## With lean-output
Read from its `JOIN.md`, which says that plan-check wins conflicts. Its three-line short set fits. Nothing was run together.

| Their line | Ours | Do |
|---|---|---|
| "Read little: ... never a whole file over 300 lines" | open the guides | add: "guides may be read whole" |
| "Write the smallest change that does the whole job. No unasked features" | the same fault elsewhere is part of the job | keep both, ours first. Ours says what "the whole job" is |
| "Any error in your last run is yours to fix first" | none in the short text | take theirs |

Leave out their "no text between tool calls", "as few responses as possible", "no further checks" and "act at once".

## With the others
- **code-map:** its command that lists everything that uses a name could help our "same fault" line in large projects. Not tested.
- **memory:** its one sentence can follow ours. No clash seen.
- **live-docs:** it says itself: do not join.

## The page check
`node dist/webcheck.js <file.html | localhost URL>` needs Chrome on the laptop and nothing else. Without its line in the brief Haiku finished the page task just as often (3/3 and 3/3), so you may leave the line out and keep the command.

## After joining
Measure on Haiku first: plain, plan-check alone, joined. Count finished tasks before cost. `eval/run.mjs` does this and continues after a usage limit. The tasks in `tasks/`, `hard/` and `final/` are all known now, so write new ones for a final exam.

Needs Node 22 or newer. One hook: SessionStart. No network use, no MCP tools.
