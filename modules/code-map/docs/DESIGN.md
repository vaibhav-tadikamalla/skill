# Design

## The real problem

Claude Code already finds code with grep and read. Each search is a turn, and each turn sends the whole
conversation again. A map saves money only if it removes turns or large reads. A map that Claude must
remember to call often is not called (CodeGraph: its best tool was picked in 3 of 37 cells).

## Three approaches

**A. Hint only.** A short text at session start: search several names at once, read line ranges, do not
re-read. No index. Nothing can be stale. Risk: it adds no knowledge.

**B. Live grep hook.** When the user sends a prompt, a hook takes the code names in it, runs `git grep`, and
adds the matching lines, grouped by file. No index, so never stale. Risk: useless when the prompt has no
exact name; noisy for common names; cannot tell two things with the same name apart.

**C. Indexed prompt hook.** As B, but answered from a small SQLite index: definitions with line ranges, users
linked through imports, and a search by plain words. Risk: more code, and an index to keep correct.

**Choice: C, with A and B kept as rivals in the test.** Only C can help when the prompt describes a behaviour
in plain words, and only C can separate same-named symbols.

**D. Give the code, not the places (added after round 3).** Same index and hook as C, but the answer holds the source of
the definition and the lines around each caller, read from disk at that moment. Three rounds with C gave no proven gain:
Claude knew where to look and still spent steps reading. C returned places only because we believed Claude must read a
file before editing it. The logs of rounds 2 and 3 show that is false: 49 of 49 edits to files not opened before worked.
Risk: a wrong guess now costs more tokens. D is wrong if it does not beat plain in two rounds.

**What would prove C wrong**
- B or A gets within 5 points of C's saving on the development tasks: ship the simpler one.
- C does not lower the cost of finished tasks after three rounds: adoption was not the problem.
- C lowers the pass rate: its answers mislead Claude.

## How it works

```
prompt -> hook -> project big enough? -> check files -> look up -> short answer added to the prompt
                        | no
                        v
                  say nothing (0 tokens)
```

**Definitions from the index, uses from a live grep.** The index stores for each file only what that file says:
its definitions, its imports and its searchable words. Uses are never stored: `git grep` finds them at question
time and the stored imports tell which definition each one means. So a changed file makes only its own rows
wrong, and re-reading that one file fixes them.

**Never stale.** Before every answer: list files with `git ls-files`, compare size and change time (ctime) with the index,
re-read those that differ. A file changed within 2 seconds of being indexed is always re-read, because
the clock may not show a second edit. Line text shown to Claude comes from the file on disk, not the index.
If the check takes too long, say nothing.

**What it returns.** At most about 9,100 characters, 2,800 measured and up to about 4,300 tokens (Claude Code cuts hook text at 10,000 characters):
- a code name in the prompt: its source, who uses it by file, and the code around callers when they are few;
- plain words only: the best few definitions with their source and where they are used.
Long bodies are cut, and the cut is stated.

**Honest about doubt.** A use is "sure" when the file defines the name or imports it from the defining file,
following re-exports. `x.name()` with an unknown `x` is listed as "name match, not sure". Lookups such as
`obj[key]()` and `getattr` are never linked; they are reported as not checked.

**Off in small projects.** Under a file-count limit the hook prints nothing. The first limit is a guess
(60 source files); measurement will set it.

**Trigger.** UserPromptSubmit hook first. To test later, one at a time: a follow-up tool, a session hint, a
note after an edit listing callers. A tool is added only if runs show Claude needs a second question answered.

**Never in the way.** Every error path exits 0 with no output. The hook has a time limit. The index lives in
the plugin's own data folder, not in the user's project. `CODE_MAP=off` disables it.

## Technology

TypeScript on Node 22, `node:sqlite`, tree-sitter grammars as wasm for TypeScript, TSX, JavaScript and
Python. Built with esbuild into `dist/`, which is committed. No network use at run time.

## Security

File contents are data. The shown code is the same text Claude would get by reading the file, so it adds no new
way in, but it does arrive without Claude asking for it. Names and paths are shown with control characters removed and lengths capped. The
answer is labelled as search results. Links that leave the project are not followed. Files that git ignores
are not indexed, which keeps most secret files out. Commands are run without a shell.
