# Comparison of the five sources

Read at the commits in `scripts/fetch-sources.sh`. Judged from code; anything taken from a README or a
benchmark file is marked "their number". `CTE` = claude-token-efficient. Token sizes are bytes / 4 (estimates).

## 1. Features

| Feature | ponytail | CTE | caveman | rtk | context-mode |
|---|---|---|---|---|---|
| Rule: write less code | Reuse ladder + "never cut" list, `skills/ponytail/SKILL.md` | missing (some old profiles only) | separate skill `skills/lean-build` | missing | missing |
| Rule: short replies | "one or two lines" ending, `SKILL.md` | whole product, `CLAUDE.md` (6 lines), `profiles/CLAUDE.compressed.md` | whole product, `skills/caveman/SKILL.md`, 9 rules + exceptions | missing | missing |
| How the rules load | SessionStart hook, `hooks/ponytail-activate.js` | copied CLAUDE.md | SessionStart full skill body `src/hooks/caveman-activate.js:440` plus a reminder every prompt `caveman-mode-tracker.js:335` | awareness file `hooks/rtk-awareness.md` | MCP instructions `src/prompt/instructions.md` |
| Subagents get rules | `hooks/ponytail-subagent.js` | through CLAUDE.md | missing in the hooks read | missing | per-tool-set cases, `src/core/policy/subagent.ts` |
| Shrink output AFTER the command | missing | missing | `updatedToolOutput`, `packages/cli/src/native-hook-fast.ts:508` | `updatedToolOutput`, `src/hooks/posthook.rs:945` area | replace path, `src/core/hooks/dispatch.ts:586` |
| Shrink output BEFORE (rewrite command) | missing | missing | missing in the hook read | `updatedInput`, `src/hooks/hook_cmd.rs:698` | separate `ctx_execute` tool |
| What is kept | - | - | error/warn/stack regex `compressors/log.go:14`, first 2 + last 2 lines `log.go:76`, facts about dropped lines `invariants.go` | per-command parsers `src/cmds/`, 60+ TOML line filters `src/core/toml_filter.rs` | best BM25 chunks, only 96 bytes `contracts/constants.ts:44` |
| Save the original | missing | missing | SQLite, 0600, size budget `engine/ccr/store_sqlite.go` | SQLite, gzip, content hash, 200 entries / 30 days `src/core/retriever.rs:18-20` | SQLite FTS5 `src/core/store/fts.ts` |
| Fetch an exact part | missing | missing | query narrowing `engine/retrieve_query.go:52` | from-line and grep `retriever.rs:110,142` | `ctx_search` tool |
| Skip short output | - | - | tiny runs kept `invariants.go` (min 3 units) | under 512 bytes (engine default) | under 4096 bytes `constants.ts:34` |
| Never return something larger | - | - | falls back to input | `posthook.rs:540` (hint counted too) | budgeted |
| Learn from a wrong cut | missing | missing | missing | counts recalls `retriever.rs:579` | "lost bet": stop cutting that source this session, `src/core/store/lost-bet.ts` |
| **Failing commands** | - | - | event not found in the fast hook | only when the command was rewritten first | event is registered (`adapters/claude-code.ts:16`), but the host has no replace field for it |
| Project map | function list, 2000 chars `hooks/ponytail-map.js` | missing | missing here | missing | missing |
| Fail open | yes | - | yes | `posthook.rs:10` | `dispatch.ts:3` |
| Off switch | `/ponytail off` | delete file | "stop caveman" | `RTK_DISABLED=1` | uninstall / config |

## 2. Who does it best

- **Less code: ponytail.** The only one that says where to stop (validation, errors, security) and to reach all callers.
- **Short replies: caveman** for exceptions (warnings, irreversible steps, asked questions); **CTE** for size.
- **Choosing lines: caveman.** Generic error regex plus an honest count of what was dropped. rtk is sharper per
  command but needs a parser for each tool, which can go stale.
- **Storing: rtk** (simple limits, dedupe). caveman's store is safer but far too big for our need.
- **Knowing when to stop cutting: context-mode** (lost bet).

## 3. Overlaps and conflicts

- Three of five shrink with the same hook field. Three of five keep a private SQLite store of originals.
- Ponytail/caveman/CTE rules overlap: "no preamble, short answer" three times.
- Conflict: context-mode denies big reads and cuts to 96 bytes; caveman/rtk keep every error line. Pick one.
- Conflict: rtk tells Claude "treat it as the complete result"; the others say "more is stored". The first invites
  hidden mistakes, the second invites extra calls.
- Conflict: caveman's reminder on every prompt against "keep always-on text tiny".

## 4. Always-on cost (estimated tokens per session)

| | Text | Tokens |
|---|---|---|
| CTE | CLAUDE.md, 352 B | ~90 |
| rtk | awareness file, 453 B | ~115 |
| ponytail | SKILL.md 3,496 B + map up to 2,000 B | ~870 to ~1,370 |
| caveman | SKILL.md 4,678 B + a reminder per prompt | ~1,170 + |
| context-mode | 9 tools + instructions | ~2,000 (their number, `bench/RESULTS.md`) |

## 5. What Claude Code already does (checked here, version 2.1.358)

A probe plugin and three commands (`success 51 KB`, `failure 26 KB`, `success 10 KB`) showed:

1. Success over ~30,000 characters: saved to `tool-results/<id>.txt`, Claude sees a 2 KB preview. Already solved.
2. **Failure over ~10,000 characters: the middle is cut, there is no file path, and the hook that fires
   (`PostToolUseFailure`) cannot replace the output.** It also only receives the already cut text.
3. Success under 30,000 characters: goes in whole. This is the only window where an output hook can save anything.

### Why output shrinking failed to lower bills

- The biggest noisy outputs, failing tests and builds, cannot be shrunk by the after-hook at all (point 2).
- Claude often pipes to `tail` or `grep` already, so the window in point 3 is small.
- Extra calls to fetch cut text cost a whole turn, and every turn re-reads the full context. context-mode's own
  runs show this: 84% fewer output bytes, yet tasks `multi-1` +29% and `big-json` +74% tokens (their numbers).
- Always-on tool descriptions are paid on every turn.
- Prompt caching is probably not a cause: their cache log shows no breaks. Not tested by us.

Ponytail's own newer run (39 tasks, Opus, no shell) says -26% cost; TokenBench says -18% with a lower pass rate.
Its saving comes from fewer output tokens and fewer turns. That is the lever to copy.

## 6. What all five miss

- The lost middle of long failing output.
- A stated size limit for their own always-on text, tested in CI.
- Fewer turns as an explicit goal ("do related calls together").
- Reusing Claude Code's own `tool-results` folder and Read/Grep, so no new tool is needed.

## 7. Decisions

| Feature | Decision | Reason |
|---|---|---|
| Less-code rules | MERGE (ponytail wording cut to a few lines) | best evidence, but 870 tokens is too much |
| Short-reply rules | MERGE (caveman exceptions + CTE size) | cheap; must not touch explanations |
| Fewer turns rule | NEW | turns are what cost |
| Success-output filter | REWRITE (caveman's keep-errors idea) | only if the measured window is worth it. **Measured: it was not, deleted in v0.2** |
| Saved original + handle | REWRITE as a plain file with line numbers | Read and grep already work on it; no tool, no DB |
| Lost bet | REWRITE (idea only, ELv2) | stops repeated wrong cuts |
| Failing output | NEW: rule to log to a file; hook alternatives only if measured | the hook cannot replace it |
| Command rewriting | DROP for now | changes what permission rules see; risk of breaking user commands |
| Per-command parsers | DROP | large, goes stale |
| Search tool / FTS | DROP | always-on cost, extra turns |
| ML line picker (trim2) | DROP | model file and complexity |
| Project map | DROP | belongs to the code-map module |
| Per-prompt reminder, modes, status line | DROP | cost with no proof of gain |
