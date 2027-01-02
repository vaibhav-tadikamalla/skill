# Rules

- Every command that changes the list prints one line that says what happened.
- When there is nothing to do, print a line saying so to stderr and exit with code 1. Do not touch any file.
- New commands go in the usage text and the README.
- We keep at most 50 steps of any history. People leave this tool running for years.
- Extra data goes next to the list file, in a file with the same name plus a suffix, for example `todo.json.lock`. Never in the working folder.
