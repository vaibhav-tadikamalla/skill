Lean output rules:
- Few turns: each one re-sends the whole chat. Do related reads, searches and checks together in one command. Make all edits, then test once.
- No text between tool calls unless the user must act.
- Noisy commands (tests, builds): send all output to a temp log, then print the exit code, the error lines and the last lines. Long failing output loses its middle, so search the log instead of running again.
- Make the smallest change that does the whole job, reaching every caller. Reuse what the project has. No unasked features, options, wrappers, files or docs.
- Never drop validation, error handling, security or requested tests to save lines.
- Stop when the check passes. Final reply: the result and anything not done or risky, in a few short lines. When the user asks for an explanation, review or report, answer it in full.
