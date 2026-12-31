# Comparison of the five memory projects

Read on 2026-12-31 at the commits pinned in `scripts/fetch-sources.sh`. I read the parts that decide
behaviour, not every file. Nothing here was run, except where it says "measured".
Paths are inside `.sources/<repo>/`.

Short names: **hippo** (kitfunso/hippo-memory), **c-mem** (thedotmack/claude-mem),
**basic** (basicmachines-co/basic-memory, ideas only), **mcp** (modelcontextprotocol/servers, `src/memory`),
**mem0** (mem0ai/mem0, library plus its Claude Code plugin in `integrations/claude-code-plugin`).

## 1. Feature table

| Feature | hippo | c-mem | basic | mcp | mem0 |
|---|---|---|---|---|---|
| **Who writes a memory** | Hooks read the user's words with patterns, no model call: `src/surface/capture/extract.ts:78-125`. Also CLI and MCP | Hooks on every tool call, then a background model (default Haiku) writes notes: `plugin/hooks/hooks.json`, `src/shared/SettingsDefaultsManager.ts:736` | The model, through skills and MCP: `plugins/claude-code/skills/bm-decide/SKILL.md` | The model, through MCP: `src/memory/index.ts:1465` | Hooks record events, a remote model extracts facts: `mem0/memory/main.py:958`, plugin `core/memory_core.py:1962` |
| **Model calls to save** | 0 by default | Yes, background | 0 extra | 0 extra | 1 per add (`main.py:958`) |
| **What starts recall** | Every prompt and session start: `extensions/claude-code-plugin/hooks/hooks.json` | Session start; per-prompt search is off by default (`SettingsDefaultsManager.ts:919`); on file read | Session start brief: `src/basic_memory/hooks/brief.py:194` | Only when the model calls a tool | First prompt of a session: `core/hook_runner.py:62` |
| **Relevance test** | Word overlap with a threshold and a minimum number of shared words: `src/base/rank/prompt-recall.ts:72`. Optional local embeddings | SQLite FTS5, AND first, then rare words with OR: `src/services/sqlite/SessionSearch.ts:596,1258` | Strict FTS, then relaxed OR, optional vectors: `services/search_service.py:284` | Plain substring of the whole query: `src/memory/index.ts:1691` | Vectors + BM25 + entity boost: `main.py:1642`, `utils/scoring.py` |
| **Can answer "nothing"** | Yes for prompt recall; but pinned and 5 recent are still sent | Only if the store is empty | Brief is always sent when set up | Yes, never pushes | Yes |
| **Budget** | 1500 tokens per prompt block, 2000 for session rules: `src/base/util/limits.ts:72`, `src/base/config/config.ts:18` | 50 past notes at start: `SettingsDefaultsManager.ts:737` | 10,000 characters: `hooks/brief.py:28` | none | 4000 characters: `core/memory_core.py:68` |
| **A fact changes** | `superseded_by` pointer set in one transaction, old row kept, dropped from recall: `src/store/sqlite/entries/entry-writes.ts:488` | Near-duplicate check (`src/services/dedup/`); I found no replace pointer in the store code I read | Author edits the note, or links `supersedes`; time ranges: `temporal.py:424` | missing (delete, then add) | Open-source `add` only adds (`main.py:881-1219`); `update` overwrites and logs history (`main.py:2052`) |
| **Contradictions** | Finds pairs with high overlap and opposite polarity, queue for a person: `src/domain/consolidate/conflicts.ts:124` | missing | missing | missing | Prompt-only in older flow: `configs/prompts.py:264` |
| **Where it came from** | Source, actor, project, session, dates | Session, project, files, date | File, plus dates the author writes | missing | Metadata, `attributed_to`, branch label: `core/memory_core.py:2435` |
| **Check against the code** | Opt-in job: takes paths, symbols and scripts from the text, compares with git: `src/domain/learn/churn-evidence.ts:36-60` | missing in the parts I read | missing | missing | Shows the branch only |
| **Secrets** | Redacts at write; provider patterns: `src/base/util/secret-detect.ts` | Largest pattern list, on by default, `<private>` tags: `src/utils/redaction.ts:308` | missing (searched, found none) | missing (searched, found none) | 8 patterns: `core/memory_core.py:140-161` |
| **Hidden instructions** | Detector plus a frame that text cannot close: `src/domain/trust/instruction-detect.ts:38,109` | Some warnings, no general detector found | Fence longer than any backtick run: `hooks/brief.py:321` | missing | missing in the parts I read |
| **View, edit, delete** | CLI, dashboard | Web viewer | Plain Markdown files: the best | Delete tools, JSONL file | Skills; data is on a remote service |
| **Trigger by file touched** | Path boost in search only | Rules with globs matched to files: `src/services/context/RuleFileMatcher.ts:27` | missing | missing | missing |
| **Runs offline, no account** | Yes | Mostly; the note writer needs a model | Yes | Yes | Plugin needs an API key |

## 2. Who does each best

- **Saving: hippo.** It needs no extra model. Its weak point is that it keeps the user's raw words. "No, use the
  other helper" means nothing next week. The model in the chat could write a clear sentence for almost nothing.
- **Saying nothing: hippo's gate.** A threshold plus a minimum of shared words is simple and testable.
- **Ranking: c-mem** picks rare words first. mem0 is stronger on paper but needs embeddings.
- **Changing a fact: hippo.** One pointer, one transaction, history kept. Everything else is weaker.
- **Checking against code: hippo**, the only one. It is off by default and runs in a batch, not at recall.
- **Secrets: c-mem has more patterns, hippo is easier to reuse.** hippo's file stands alone and is MIT.
- **Hidden instructions: hippo and basic.** Both say the frame is the real protection and patterns only help.
- **User control: basic.** Plain files beat any viewer.

## 3. Overlaps and conflicts

Same idea, several builds: full-text search with a relaxed second try (c-mem, basic, mem0); redact by pattern (hippo,
c-mem, mem0); session-start digest (all except mcp); frame stored text (hippo, basic).

Cannot live together:
- "Send a digest every session" (c-mem, basic, hippo pins) against "load nothing by default". We chose nothing at first. After exam 1 we changed to a short list of all notes (see RESULT.md).
- "A model writes notes in the background" (c-mem, mem0) against "no extra model calls". We choose none.
- "Memory strength fades with time" (hippo) against "a rule stays true until replaced". hippo's own test says fading made
  no measurable difference (its README, line 783). We drop fading.
- "Plain files are the truth" (basic) against "a database is the truth" (others). One must be the master.

## 4. Always-on cost, before doing anything useful

Estimates: characters / 4, from the text in the code. Not measured. Claude Code now loads MCP tool
descriptions only when searched for (docs: "Scale with MCP tool search"), so the tool column is a cost only when that is off or
a tool is loaded.

| | Skill descriptions | MCP descriptions if loaded | Pushed text per session |
|---|---:|---:|---|
| hippo | ~45 | ~1,100+ | up to 2,000 at start, up to 1,500 per changed block |
| c-mem | ~2,300 | ~4,200 | 50 past notes at start |
| basic | ~560, plus ~870 for its output style | 20 tools, not counted | up to ~2,500 |
| mcp | 0 | ~830 | 0 |
| mem0 | ~270 (most skills are user-only, so really less) | under ~2,000 | up to ~1,000 on the first prompt |

## 5. What all five miss

1. **The search words are not the rule's words.** "Never use floats for prices" does not match "add a discount field".
   hippo and mem0 reach for embeddings. Nobody asks the model that is *already writing the note* to list when it applies.
2. **Good text without a model call or a tool call.** Either raw words (hippo), a tool call and permission prompt (basic, mcp), or a second model (c-mem, mem0).
3. **Checking at the moment of use.** hippo checks in a batch job. A stale path can still be shown today.
4. **Working with Claude Code's own memory.** It already saves direct requests. None aim only at what it misses.
5. **Showing the user** what was saved, in the chat, at that moment.

## 6. Decisions

| Feature | Decision | Reason |
|---|---|---|
| Capture | MERGE | hippo's no-model trigger, but the model in the chat writes the sentence |
| Relevance gate | REWRITE | Same idea as hippo's gate, much smaller, over "when it applies" words |
| Embeddings, rerankers, graphs | DROP | Heavy for 8 GB, no proof they are needed for tens of notes |
| Replace a fact, keep history | REWRITE | hippo's pointer is right; its code is tied to tenants and scopes |
| Conflict queue for a person | DROP | Nobody will review a queue; the newest wins and history stays |
| Check against code | REWRITE | Do hippo's reference check at recall, not in a batch |
| Secret redaction | TAKE | hippo's `secret-detect.ts`: MIT, stands alone, careful with false alarms |
| Instruction detector and frame | TAKE (part) | hippo's patterns and frame, cut to one kind |
| Fading strength | DROP | Its maker measured no difference |
| Session digest | DROP | Costs every session, against our main goal |
| Trigger by file touched | LATER | Good idea from c-mem; add only if a failed run shows the need |
| MCP server | DROP | No tool is needed to save or recall |
| View, edit, delete | REWRITE | A user-only command: costs nothing until used |

## 7. A correction to the brief

The brief quotes hippo at 12% against 26%. That is its Round 3 on Opus. Later rounds in the same README are different:
Round 4 on Sonnet 42% against 81%; Round 5 on Sonnet 10.9% against 83%; Rounds 6 and 7 on Opus together 17% against 27%, where the control was
hippo with saving off. All are the maker's own numbers. The useful lesson: built-in memory often misses corrections, and
rules that begin with "No:" were repeated far more (46.6% against 12.6%) than the same rule written plainly.
