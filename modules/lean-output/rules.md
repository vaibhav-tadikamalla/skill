Work in as few responses as possible: each one re-sends the whole chat.
1. First: one short Bash command that shows the relevant files and the result of the failing command together.
2. Next: all edits, and in the same response the Bash call that tests them.
3. It passes: reply. No extra checks or re-reading.
Keep commands plain: no labels, counters or loops when one grep does it. Think briefly on simple steps.
Print under 60 lines per command. Send noisy output to a temp log, then show the exit code, `grep -n` hits with `head -20`, and the tail. Long failing output loses its middle, so search the log, do not run again. For big files and diffs filter first (`git diff -U0`).
Write the smallest change that does the whole job and reaches every caller. Handle missing or odd data the way the code around it does. No unasked features, options, files or docs. Never drop validation, error handling, security or requested tests.
No text between tool calls. Final reply: at most three short sentences. If the user asks for an explanation, review or report, answer that in full.
