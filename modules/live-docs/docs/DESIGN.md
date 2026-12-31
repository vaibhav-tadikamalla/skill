# Design

## The user's problem

Claude learned a library at an older version. The project has a newer one. Two things then happen:

1. **Loud change:** the old code raises an error. Claude runs it, reads the error, fixes it. Costs a turn or two.
2. **Silent change:** the old code still runs and gives a wrong answer. Nobody notices.

The second is the dangerous one, so it comes first in everything below.

## Three approaches

| | A. Note at the start | B. Check at the moment of writing | C. Tool that waits to be called |
|---|---|---|---|
| How | SessionStart hook reads the lock file and adds a note per changed library | PostToolUse hook looks at the code Claude just wrote. If it uses something that changed in the *installed* version, it adds only that entry | MCP server or skill, like the five sources |
| Cost when nothing is wrong | up to 500 tokens per changed library, in every chat, even for unrelated work | 0 | 300 to 1,600 tokens in every chat |
| Cost when something is wrong | already paid | about 100 tokens and one more edit | a search, a fetch, thousands of tokens |
| Main weakness | pays for libraries the task never touches | needs a pattern to recognise the old form | is often never called |
| Simplicity | simplest | simple | most complex |

**Choice: B.** It is the only one that costs nothing on stable libraries and on correct code, and does not rely on Claude
knowing that it is out of date. A is the fallback, and is what we try next if B fails.

**What would prove B wrong** (any one is enough):
- plain Claude Code already passes the changed-library tasks, so there is nothing to win;
- in failed runs the hook did not fire, because the patterns miss how Claude really writes the code;
- the hook fired but Claude ignored it;
- the extra edit costs more than 5% on average.

## How it works

1. Claude writes or edits a file, or writes one through Bash. The hook gets the new text.
2. Find imported packages in the file. No known package: exit, no output.
3. Find the exact version: the installed package first (`node_modules/x/package.json`, `*.dist-info`), then the lock file.
   The nearest one going up from the file wins. If installed and locked versions differ, use the installed one and say so.
   If only a range like `^5` is known, stay silent: we never guess a version.
4. For each entry of the note whose version range contains that version, test `when` (old form is present) and `unless`
   (already handled). Entries already shown in this session are skipped.
5. Add at most 500 tokens: silent entries first, each with what changed, the new form, a tiny example and a source link.
6. "More on request" is a command named in the note (`live-docs show polars`), so it costs nothing until used.

## Notes

One JSON file per library in `notes/`. An entry has `kind` (silent or error), `since`, `when`, `unless`, `text`,
`source`, and a `proof`: a small program with the output expected on the old **and** on the new version.
`npm run verify-notes` installs both versions and runs every proof. An entry without a passing proof is not shipped.

Rule for what goes in, so that notes are not written to fit the tests: every change that the official guide marks as silent or
that we could show to be silent, for code a normal user writes; then loud changes only if the error message does not
already tell the fix. Notes are plain data. The hook never runs code from a note, a page or the project.

## Safety

- Any error, timeout or strange input: exit 0 with no output. Timeout 5 seconds. Never `decision: block`.
- No network in the hook. Fetching happens only when notes are built, with robots.txt respected.
- Text is written as facts, not orders. The hooks page advises this, because orders can look like an attack.
- The hook prints only text that ships in `notes/` and a checked version number. Nothing from project files is repeated.
- Off switch: `LIVE_DOCS=off`, or disable the plugin.

## Choices that differ from the brief, and why

- **No SQLite yet.** A few JSON files read by name are faster and simpler. Revisit if search is ever needed.
- **No MCP server.** Its descriptions would cost tokens in every chat for something a hook does for free.
- **Known gap:** libraries without a note get no help. Making notes for new libraries on the user's machine comes after the
  first measured gain.
