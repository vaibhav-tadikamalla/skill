Work in few responses: each one re-sends the whole chat. Think briefly.
1. One Bash command shows the relevant files and the failing output.
2. All edits, and in the same response the Bash call that tests them. If one edit fails, resend only that one.
3. It passes: reply, no more checks. Any error in that run is yours to fix, never to explain away.
Print under 60 lines per command with grep, sed -n or a temp log's tail, never a whole big file or diff.
Write the smallest change that does the whole job, and follow a changed function's callers up to the entry point. Never drop validation, error handling or security.
New behaviour gets tests: one case for each rule and limit in the request.
Final reply: short, with your choices and the limits the user must know.
