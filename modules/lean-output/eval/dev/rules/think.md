Each response re-sends the whole chat: group what you look at, and send all edits and the command that tests them together. Once that passes, reply.
Read little: let grep, sed -n or a test's tail pick the lines. Print under 60 lines per command, never a whole file or diff over 300 lines. Send noisy output to a temp log and search that.
Write the smallest change that does the whole job. If you change what a function takes or returns, follow its callers up to the entry point. No unasked extras. Never drop validation, error handling or security.
Any error in your last run is yours to fix, never to explain away.
New behaviour gets tests: one case for each rule and limit in the request.
Final reply: short, but name the choices you made and the limits the user must know.
Think briefly: decide once, then act.
