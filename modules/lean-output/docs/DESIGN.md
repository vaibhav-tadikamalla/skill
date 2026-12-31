# Design

**User problem.** The bill for a finished task is too high. Per task it is roughly:
`turns x context re-read (cheap each, but many) + new input stored in cache + output tokens (dearest)`.
So: fewer turns, less written, less junk read. Smaller command output alone does not count.

## Three approaches

| | A. Short rules only | B. A + output filter after success | C. Rewrite commands before they run |
|---|---|---|---|
| How | One fixed text (<250 tokens) added at session start and to subagents | A, plus a PostToolUse hook that trims noisy successful output and saves the original | A PreToolUse hook wraps commands, logs everything, returns a digest |
| Reaches failing output | by advice | no (host limit, see COMPARISON §5) | yes |
| Risk | Claude may ignore it | cut text leads to extra calls | permission rules see a changed command; shell edge cases |
| Always-on | ~200 tokens | ~200 tokens | ~200 tokens |

**Choice: B, built so that A can be measured alone.** A is the simplest thing that could work and carries the lever
with the best outside evidence. B adds the safe part of output trimming. If B does not beat A, the filter is removed.
C is the reserve approach if A and B fail.

## What would prove this wrong

- Total cost per finished task is not at least 20% lower than plain Claude Code on the 8 development tasks, or any
  drop in tasks passed. Or: A alone does as well as B (then delete the filter). Or: Ponytail's full text beats us
  (then our short text is too short).

## Parts

1. `hooks/session-start` prints `rules.md`. Same bytes every time: no dates, paths or state, so caching is safe.
   Also used for SubagentStart. A unit test fails if it grows over 1,400 characters (first limit was 1,000).
2. `hooks/post-bash` (PostToolUse, Bash only):
   - Does nothing if: output under 4,000 characters, interrupted, image, already saved by Claude Code, the command
     reads a file on purpose (`cat`, `sed`, `grep`, `git diff/show`...), or the saving is under 30% / 2,000 characters.
   - Always keeps: first and last lines; every line with error, warning, fail, exception, deprecated, denied, a
     `file:line` reference or a stack frame; and neighbours of those lines. **Unsure means keep:** only lines
     that belong to a repeated shape (same text once numbers and names are masked, 5 times or more) may be dropped.
   - Each gap says how many lines and which line numbers were left out, e.g. `[lines 12-340: 329 similar lines]`.
   - Full original is saved first (folder 0700, file 0600) in Claude Code's own `tool-results` folder for the session,
     and the note gives the path. Claude uses Read or grep with the shown line numbers. If saving fails, nothing is cut.
   - If Claude opens the saved file, the same command is never cut again in that session (lost bet).
3. Failing output: rules advise writing long runs to a log file and reading the needed part, as the host cuts the middle.

## Fixed limits

- Rules never apply to explanations the user asked for, and never remove validation, error handling, security or tests.
- Any exception, bad input or timeout: print nothing, exit 0. Claude continues with the original output.
- Off switch: `LEAN_OUTPUT=off`; `LEAN_OUTPUT=rules` keeps only part 1.
- No network, no MCP tool, no dependency, no database. SQLite was considered: plain files need no tool to read back.
- TypeScript in `src/`, compiled files in `dist/` are committed.
- Command output is data: it is only copied, never interpreted, and never placed in the instructions channel.

## Changed after measuring

- The rules moved from "be brief" to a workflow with few requests (round 2). That is where the module's own saving comes from.
- Added in round 6: `/lean-output:setup`, typed by the user. It writes `skillListingMaxDescChars: 150` to the user's settings,
  which shortens Claude Code's own start-up skill list by about 1,900 tokens. It is opt-in because it is the user's file,
  and it has a price: Claude sees shorter skill descriptions and may pick a skill by itself less often. Not tested.
- The trimming hook is **unproven**: Claude already sends noisy output to a file, so the hook had nothing to do.
