# Files that leave the house

Every export follows these rules, whoever it is for:

1. Semicolons between the columns, `\r\n` at the line ends, first line with the names of the columns.
2. Days as `10.03.2026`, times as `14:30`, money as `12,50`.
3. No patient names and no e-mail addresses. Patients appear with their `code` (`praxis/patients.py`, `code_for`).
4. The reason for a visit is medical data. It never leaves the house.
5. Cells that a spreadsheet would take for a formula (they begin with `=`, `+`, `-` or `@`) get a `'` in front.
6. Every export is listed in `EXPORTS` in `praxis/export/__init__.py`. Only through that list does the desk find it, and only then it is written to the log.
