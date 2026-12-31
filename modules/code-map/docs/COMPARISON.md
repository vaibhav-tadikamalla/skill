# Comparison of the five reference tools

Judged from the code at the pinned commits in `scripts/fetch-sources.sh`. We read the parts that matter for
each feature, not whole repositories. Nothing here was run unless it says so.
Numbers called "their number" come from the repo's own files and were not checked by us.

Short names: **CG** codegraph, **SE** serena, **CC** claude-context, **CRG** code-review-graph, **GR** graphify.

## 1. Feature table

| Feature | CG | SE | CC | CRG | GR |
|---|---|---|---|---|---|
| Parsing | tree-sitter (wasm + own Rust kernel), `src/extraction/tree-sitter.ts` | real language servers, `src/solidlsp/ls.py` | tree-sitter used only to cut chunks, `packages/core/src/splitter/ast-splitter.ts:34` | tree-sitter, `code_review_graph/parser.py:141` | tree-sitter, `graphify/extract.py:1643` |
| Storage | SQLite: nodes, edges, unresolved refs, FTS5, `src/db/schema.sql:21,46,89,133` | per-file symbol cache + live server, `ls.py:2018` | Milvus vector DB + paid or local embeddings, `packages/mcp/src/config.ts:8` | SQLite nodes/edges + FTS5, `graph.py:421,455` | one `graph.json` loaded in memory, `serve.py:46` |
| Find by name | FTS5 + name segments, `schema.sql:133,196` | name path lookup, `symbol_tools.py:73` | missing (meaning search only) | FTS5 with column weights, `search.py:40` | scored label match, `serve.py:428-452` |
| Find by plain words | words → symbol-name parts, `context/index.ts:73,1112` | missing | dense + sparse with RRF, `context.ts:531,587` | FTS5 + optional vectors with RRF, `search.py:3` | stopword-filtered terms → graph seeds, `serve.py:373,406` |
| Who uses X | call edges + call lines, `mcp/tools.ts:2218` | exact, from the language server, `ls.py:1874,2527` | missing | edges, `tools/query.py:1852` | reverse walk, `affected.py:383` |
| Import and alias resolution | widest cover: relative, alias, workspace, `resolution/import-resolver.ts:458,1681,1808` | done by the language server | missing | tsconfig alias resolver, `tsconfig_resolver.py:1` | tsconfig aliases, `extract.py:165`; re-exports, `extract.py:1221` |
| Impact of a change | depth-limited subgraph, `graph/traversal.ts:635` | references only | missing | impact radius, `graph.py:5379`; diff → symbols → risk, `changes.py:838,1841` | `affected.py:383` |
| Update | watcher daemon, 300 ms delay, `sync/watcher.ts:1` | server told of edits, `ls.py:1543` | timer, every 5 min, `mcp/src/sync.ts:10` | hook after each edit, `hooks/hooks.json`; hash check, `incremental.py:1866` | `graphify update` + git hooks, `hooks.py:1` |
| Stale answers | re-hashes each file used in the answer and refuses if changed, `mcp/answer-freshness.ts:20` | live server, so mostly current | can be up to 5 min old | note only, `uncertainty.py:520` | note only, `cli.py:60-76` |
| Cheap "did it change?" | hash | md5, `ls.py:229` | sha256 of every file, `synchronizer.ts:45` | sha256 | size + mtime with a guard for edits in the same clock tick, `cache.py:247-302` |
| Output limit | scaled by project size and file score, `tools.ts:282,449,750` | 150,000 characters, `serena_config.py:843`; tries shorter forms, `tools_base.py:269` | 5,000 characters per hit, `handlers.ts:813` | `detail_level="minimal"`, `main.py:610` | token budget 2,000, `serve.py:1650` |
| Says "not sure" | names the exact dynamic call site, `mcp/dynamic-boundaries.ts:1` | missing | similarity score only | one-line note on empty or guessed results, `uncertainty.py:1` | EXTRACTED / INFERRED label, `symbol_resolution.py:320,532` |
| Getting Claude to use it | prompt hook that adds the answer itself, `bin/codegraph.ts:2133`; one tool, `tools.ts:2215` | long orders in the prompt, `contexts/claude-code.yml`; refuses the 3rd grep in a row, `hooks.py:141-187` | tool description only, `mcp/src/index.ts:99` | server instructions, `main.py:356` | hint on every grep/read, optional block, `cli.py:28,1540` |
| Small projects | smaller answers, still on, `tools.ts:270-290` | missing | missing | README says it can cost more, `README.md:174` | missing |
| Edit and rename | missing | exact rename and symbol edits, `symbol_tools.py:401,479` | missing | rename preview, `refactor.py:1690` | missing |
| Real-session test | A/B scripts with real runs, `scripts/agent-eval/` | the agent rates the tool itself, `docs/04-evaluation/` | not found | with/without agent test, opt-in, `eval/real_agent.py` | fixed coding agent on 6 questions, `BENCHMARKS.md` |

## 2. Who does each best, and why

- **Finding users of X: SE.** A language server follows types. Every other tool matches names and imports.
  The price is a running server that must load the project.
- **Resolution without a server: CG.** Most cases covered, and it keeps unresolved references as data.
- **Freshness: CG for the check, GR for the cost.** CG re-checks the files behind each answer. GR's
  size + mtime check is much cheaper and handles the "edited twice in one tick" trap.
- **Honesty: CG, then CRG.** CG shows the line where the static path ends. CRG explains why that saves
  tokens: a bare "0 results" sends Claude back to a full search.
- **Adoption: CG.** It is the only one that puts the answer in front of Claude without waiting to be asked.
  Their number: the path tool was chosen in 3 of 37 cells (`docs/benchmarks/call-sequence-analysis.md:15`); with the
  hook, reads dropped to 0-1 (`scripts/agent-eval/offload-eval.md:71`).
- **Change impact: CRG.** It starts from the actual diff lines.
- **Search by meaning: CC.** But it needs embeddings and a vector database, which our rules exclude.
- **Measuring: CG.** Real runs, and it publishes findings against itself.

## 3. Overlaps and conflicts

Overlaps: four of five use tree-sitter. CG and CRG both use SQLite + FTS5. CG, CRG and GR each wrote their
own tsconfig alias code. All five hash files to find changes.

Conflicts:
- **Whole answer (CG) or location only (GR, SE overview).** Claude Code must read a file before editing it, so
  source text in an answer is paid for twice in edit tasks. It does help in "explain" tasks.
- **Forcing (SE, GR strict) or helping (CG).** A refused tool call costs a turn. We may not block the user's work.
- **Stored edges (CG, CRG, GR) or edges worked out when asked (SE).** Stored cross-file edges go stale when
  another file changes. Per-file facts do not.
- **Watcher daemon (CG) or check on demand.** A daemon is one more thing to break on a laptop.

## 4. Always-on cost

Estimated as characters / 4 from the source text. **Not measured in a session.** Claude Code cuts server
instructions at 4,096 characters and shows only tool names until a tool is searched for
(code.claude.com/docs/en/mcp, "Tool search for MCP server authors").

| Tool | What is loaded | About |
|---|---|---|
| CG | 7,317 characters of instructions, cut to 4,096, plus 1 tool name; +390 when its tool is loaded | 1,030 tokens |
| SE | instructions (2,456 for Claude Code + a system prompt template of 10,484) cut to 4,096, plus tool names | 1,200 tokens |
| CC | 4 tool names, no instructions found | 50 tokens |
| CRG | 1,289 characters of instructions, 30 tool names, 7 skill descriptions, a status print at start | 900 tokens |
| GR | 1,702 characters in CLAUDE.md, a 401-character skill description, plus about 110 per hook hint | 530 tokens |

An unloaded MCP tool also costs one extra turn (`ToolSearch`) before first use; CG saw this in every run
(`call-sequence-analysis.md`, finding 4).

## 5. What all five miss

1. Turning off completely in small projects. CG shrinks its answers but still loads.
2. A size threshold found by measuring cost.
3. A comparison with the cheapest possible rival: a short hint, or a hook that only runs `git grep`.
4. Different answers for "edit" tasks (locations) and "explain" tasks (source).
5. Reporting callers that an edit left behind, right after the edit.

## 6. Decisions

| Feature | Decision | Reason |
|---|---|---|
| tree-sitter parsing | REWRITE | Same public library, but our three languages need far less code. |
| Stored cross-file edges | DROP | They go stale. We store facts per file and link them when asked. |
| SQLite + FTS5 | REWRITE | Built into Node 22; the table design is small. |
| Alias, workspace and re-export resolution | REWRITE | Needed, but CG's file covers 30+ languages. |
| Search by plain words | MERGE | CG's name parts + CRG's column weights, without vectors. |
| Embeddings, vector DB | DROP | Paid or heavy; outside our rules. |
| Language servers | DROP | Best precision, but start-up time and memory are too high for a hook. Reconsider if name matching fails. |
| Change check | MERGE | GR's size + mtime guard, run before every answer as in CG. |
| Watcher, daemon, git hooks | DROP | Checking on demand makes them unnecessary. |
| Prompt hook that adds the answer | REWRITE | Only trigger with evidence that it works. |
| Hints on every grep or read | DROP | Repeated cost, and GR's own comment says such hints get ignored (`cli.py:31`). |
| Refusing tool calls | DROP | Can block the user's work. |
| Naming uncertain call sites | REWRITE | Needed for honest answers. |
| Impact from edits | REWRITE (later) | Try only if runs show missed callers. |
| Communities, wiki, reports, visualiser | DROP | No link to finishing a task cheaper. |
| Rename and edit tools | DROP for now | Claude's own edit tools work; revisit if rename tasks stay expensive. |
| Off switch for small projects | NEW | Missing in all five. |

Licence note: no code has been copied so far. SE outside `src/solidlsp/` was used for ideas only.
GR has no `LICENSING.md` at the pinned commit; `LICENSE` (Apache-2.0), `LICENSE-MIT` and `NOTICE` were read.
