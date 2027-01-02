# Security notes

- Contact data comes from strangers. A spreadsheet runs a cell that starts with `=`, `+`, `-` or `@` as a formula. In every file made for a spreadsheet, put a single quote `'` in front of such a cell, and take it off again when reading our own files back.
- The commands print one clear line and exit with code 1 when something is wrong. No stack traces.
- Never leave the data file half changed: if any row is bad, change nothing.
