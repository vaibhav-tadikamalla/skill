# For the chat that joins the modules

## What to take
One sentence, at the start of each chat. The joined plugin can put it at the end of another module's start text, so it needs no hook of its own:

```
When the user corrects your work or mentions a rule, decision or fact about this project, save it to your memory before you finish, even if they do not ask you to remember it.
```

- **62 tokens** in the first request (Sonnet, 57 to 72). Nothing per message. No Node, no database, no command.
- Keep the words. The numbers in `RESULT.md` are for exactly this text, printed by a SessionStart hook without a matcher, so also after `/clear` and after compacting.
- It needs Claude Code's built-in memory. If that is off, leave the sentence out.

## When to switch it on
- **Sonnet: optional.** 0/8 repeated mistakes against 2/8, which can be luck. The gain seen so far is facts that change.
- **Haiku: it helps little.** Version 1, commit `fa58e2c`, was clearly better there (`git checkout fa58e2c -- modules/memory`). It costs about 700 tokens with 20 notes.
- If the joined plugin has too many start tokens, drop this after everything that carries a proven gain.

## Clashes, read from the other branches, not run together
| Module | Clash | Do |
|---|---|---|
| lean-output | "as few responses as possible", "no unasked files": Claude may take saving a note for unasked work | Put our sentence after its rules, or add "saving a memory is part of the job" and measure |
| plan-check | None with its Stop hook any more: version 1's `Memory:` line is gone | Keep its lines first |
| code-map | None. Its JOIN.md still says that memory uses UserPromptSubmit. That is no longer true | |
| live-docs | None found | |

Start tokens by each module's own numbers: lean-output 430, plan-check 275, code-map 156, memory 62, live-docs 0. Together about 920.

## Measure after joining
Count first how often a note is saved at all. With Haiku the sentence was often forgotten (16 of 24 runs saved), and a longer start text may make that worse.
