# 003 Stored data

The data file of the shop is years old. When the meaning or the name of something stored changes, old records have to be changed too. That is a step in `src/migrations/index.js`: a new number at the end, the old ones stay as they are. `openDb` runs the missing steps. A step must be safe for records that already have the new form.
