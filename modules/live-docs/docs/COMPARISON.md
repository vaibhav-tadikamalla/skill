# Comparison of the five sources

Read at the pinned commits in `scripts/fetch-sources.sh`. Judged from code, not from READMEs.
Paths are shortened: C7 = `context7/packages/mcp/src/lib`, DMS = `docs-mcp-server/src`,
CTX = `context/packages`, GIT = `git-mcp/src/api`, DW = `deepwiki-open/api`.
"Missing" means searched for and not found.

## 1. Feature table

| Feature | context7 | docs-mcp-server | neuledge/context | git-mcp | deepwiki-open |
|---|---|---|---|---|---|
| Finds the installed version from a lock file | Missing in code. The tool text asks the model to pass `version` (C7/tool-descriptions.ts, `queryDocsDescription`) | Missing. Caller passes a version | Missing. Caller picks `name@version` | Missing | Missing |
| Picks a stored version | Done on its hosted service, not in this code | Literal, then semver; an exact request may silently match an **older** one, `<=requested` (DMS/store/DocumentManagementService.ts:548-569) | One SQLite file per `name@version`, exact | Missing: one branch only (GIT/utils/github.ts:110) | Missing: `--depth=1` clone of one branch (DW/repository.py:202) |
| What changed between versions | `get-upgrade-guide`: includes "behavior changes that raise no error", off by default and answered by the hosted service (C7/experimental-tools.ts:161-177) | Missing, and it **skips** CHANGELOG files by default (DMS/scraper/utils/defaultPatterns.ts:13) | Missing, and it **skips** changelog and history files (CTX/context/src/git.ts:106) | Missing | Missing |
| Steps in without being asked | Rules text and server instructions only (C7/server-instructions.ts:62, rules/context7-mcp.md). No hooks | Missing | Tool description only (CTX/context/src/guidance.ts) | Tool description: "Always call this tool first" (GIT/tools/commonTools.ts:923) | Missing (it is a web app) |
| Search | Hosted | FTS5 + optional vectors, merged with RRF (DMS/store/documentSearch.ts:130, 222) | FTS5 with BM25 weights title 5, section 10, body 1 (CTX/context/src/search.ts:70) | Vectors in a cloud store (GIT/utils/vectorStore.ts) | Embeddings, 350-word chunks (DW/config/embedder.json:38) |
| Splitting pages | Hosted | By heading, then separate splitters for code, tables, lists (DMS/splitter/SemanticMarkdownSplitter.ts) | By heading, hard limit 1200 tokens (CTX/context/src/build.ts:35), careful about code fences (markdown-fences.ts) | Fixed-size pieces | Words, with line numbers kept (DW/rag/pipeline.py:178) |
| Putting pieces back together | Hosted | Adds parent, siblings, children (DMS/store/assembly/strategies/) | Joins neighbours and stops at 2000 tokens (search.ts:12, `applyTokenBudget`) | Missing | Prompt holds the top results |
| Limit on answer size | Hosted | Result count, not tokens | 2000 tokens | Missing: can return a whole docs file | Missing |
| llms.txt | Hosted | Used to find links (DMS/scraper/utils/llmsTxtParser.ts) | Follows links, same host, max 500 (CTX/context/src/llms-txt.ts) | First choice, then README (GIT/tools/commonTools.ts:63-209) | Missing |
| robots.txt | Missing | Missing | Missing | Yes, with bugs, see below (GIT/utils/robotsTxt.ts) | Missing |
| Works offline after first fetch | No | Yes | Yes, best | No | Partly, needs a model |
| Fetched text treated as data | One line in the upgrade tool text | Safe front matter, private-address block (DMS/utils/accessPolicy.ts) | Missing | Missing | Missing |
| Runs examples to check them | Missing | Missing | Missing | Missing | Missing |
| Registry version lists and dates | Missing | Missing | npm, PyPI, Maven, Hex, Go, with dates (CTX/registry/src/version-check.ts) | Missing | Missing |
| Links back to the source | Yes | Page URL | File path in package | URL | File and line links (DW/services/wiki/content.py:60-73) |
| Needs an account, a paid API or a model | Hosted service, limits without a key | No | No | Cloudflare + vector store to self-host | LLM and embedding model |

## 2. Who does each part best

- **Version choice:** neuledge. One file per exact version cannot mix versions. docs-mcp-server falls back
  to an older version, which for this problem is the exact failure we want to prevent.
- **What changed:** context7 is the only one that treats it as its own feature, and its request shape
  (list the APIs you use, get only matching changes) is right. The answering part is not in the code.
- **Stepping in:** context7 has the best wording and real numbers in its comments: a stronger first line
  raised use from 17.1% to 33.3% of Codex users with a docs query (C7/server-instructions.ts, comment on `CODEX_FIRST_LINE`; their own
  figure). That is still two thirds not calling. Nobody uses hooks, so nobody solves it.
- **Search:** neuledge for our size. No model, small, title-weighted, with a token limit.
  docs-mcp-server is stronger for large sites but needs embeddings to show it.
- **Splitting:** docs-mcp-server keeps code and tables whole. We need far less than it does.
- **robots.txt:** git-mcp is the only one, but its parser is wrong in three ways: several `User-agent` lines sharing
  one group are split so rules are lost, any `Allow` beats a longer `Disallow`, and with no `*` group
  it applies the first group, meant for another robot. It also allows access on any error.
- **Safety:** docs-mcp-server (blocks private network addresses, disables code in front matter).

## 3. Overlaps and conflicts

Overlaps: heading-based splitting (three times), llms.txt reading (three times), full text search (twice),
"please call me" text (three times).

Conflicts:
- "Fall back to an older version" against "exact version or say so". We take the second.
- "Skip changelogs as noise" against our main source of facts.
- "The model asks" (all five) against "step in by itself".
- Whole-site indexes against a 500-token note. An index answers "how do I use X". We need "what is different now".

## 4. Always-on cost

Tokens added to every chat before any use. **Estimates from source text at 4 characters per token,
not measured in a running chat.** JSON parameter schemas are extra.

| Tool | What is always loaded | Estimate |
|---|---|---|
| context7 | instructions about 1.7k characters + two tool descriptions about 3k; optional rule file 1.75k | about 1,150, or 1,600 with the rule |
| docs-mcp-server | 12 tools, about 5.4k characters with parameters | about 1,350 |
| neuledge/context | 3 tools, about 2k characters | about 500 plus schemas |
| git-mcp | 3 to 4 tools per repository, or 5 generic | about 300 to 500, times the number of repositories |
| deepwiki-open | nothing, it is a separate web app | 0, but not usable inside Claude Code |

If Claude Code defers MCP tools, less is loaded at first, but then the model must first search for them.

## 5. What all five miss

1. Reading the lock file.
2. Acting by themselves at the moment library code is written.
3. Staying silent for libraries that have not changed.
4. Separating *silent* changes from changes that raise an error. The model can fix an error by itself; it cannot see a silent one.
5. Checking that an example runs on the version it claims to describe.
6. A correct robots.txt reader.

## 6. Decisions

| Feature | Decision | Reason |
|---|---|---|
| Lock file and installed package reader | REWRITE (new) | None has it |
| Exact version, no silent fallback | REWRITE (neuledge idea) | Mixing versions is the bug itself |
| "What changed" notes | REWRITE (context7 idea) | Its answers come from a hosted service |
| Stepping in through hooks | REWRITE (new) | None has it, and waiting to be called fails |
| Version lists with release dates | REWRITE (neuledge idea) | We need two of its registries, about 20 lines |
| Full text search | DROP for now | Notes are small enough to select by name and pattern |
| Splitting and reassembly | DROP | No site index is built |
| Embeddings | DROP | Needs a model or an API |
| llms.txt crawl | DROP for now | Tells how, not what changed |
| robots.txt | REWRITE | git-mcp's parser has errors, and longest-match rules are short to write |
| Private address block, text as data | REWRITE (docs-mcp-server idea) | Needed as soon as we fetch pages |
| Always-on "call me first" text | DROP | Costs tokens in every chat and is still ignored |
| Wiki and code map | DROP | Different problem, needs a model |
