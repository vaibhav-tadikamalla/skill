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
2. Removed in v0.2: a hook that trimmed long successful output and saved the original.
3. Failing output: rules advise writing long runs to a log file and reading the needed part, as the host cuts the middle.

## Fixed limits

- Rules never apply to explanations the user asked for, and never remove validation, error handling, security or tests.
- Any exception, bad input or timeout: print nothing, exit 0. Claude continues with the original output.
- Off switch: `LEAN_OUTPUT=off`.
- No network, no MCP tool, no dependency, no database. SQLite was considered: plain files need no tool to read back.
- TypeScript in `src/`, compiled files in `dist/` are committed.
- Command output is data: it is only copied, never interpreted, and never placed in the instructions channel.

## Changed after measuring

- The rules moved from "be brief" to a workflow with few requests (round 2). That is where the module's own saving comes from.
- Added in round 6: `/lean-output:setup`, typed by the user. It shortens Claude Code's own start-up skill list. First with limit 150 (1,905 tokens less on Haiku),
  since v0.2 with 400 (1,133 tokens less), because 150 made Claude pick the right skill less often (8/20 against 24/40; with 400 18/30).
  It is opt-in: it is the user's file, 400 still hides one skill, and on real work it gave no clear saving.
- The trimming hook was **deleted**: it fired 0 times in the 100 runs with the final rules, because Claude already sends noisy output to a file.
- A hook that stops big prints **before** they run was built in the final round and **deleted**: it never acted on Haiku and was not proven on Sonnet (`docs/RESULT.md`).
  So approach A plus the setup is what remains. The original output is kept in that log file, by rule and not by force.
