# Evaluation

**Frozen before the first measured run. Tasks, checks and target are never edited to improve a result.**

## Target
- Changed libraries: at least **10 percentage points** more tasks passed than plain Claude Code.
- Total cost: at most **5% more** than plain. Stable libraries: **no extra cost**.
- It counts only if it holds over repeated rounds. If the difference could be luck (Fisher exact p > 0.05), write "no clear difference".

## Tasks
12 tasks, 10 libraries, Python and TypeScript. Development: `tasks/` (8). Final exam: `locked/` (4), run once at a milestone with `--exam`.

| Task | Library | Group | Affected by a 2026 change? |
|---|---|---|---|
| polars-order-lines | polars 2.2 | changed | yes, silent |
| pandas-epoch | pandas 3.1 | changed | yes, silent |
| yaml-config | js-yaml 5.6 | changed | yes, silent |
| cli-colour | commander 15.1 | changed | yes, silent |
| duckdb-tax | duckdb 2.0 | changed | yes, raises an error |
| polars-top-products | polars 2.2 | changed | no, ordinary work |
| stable-jinja-invoice | jinja2 | stable | no |
| stable-lodash-group | lodash | stable | no |
| *locked* money-parse | bignumber.js 11.2 | changed | yes, only for bad input |
| *locked* pandas-clean-text | pandas 3.1 | changed | yes, silent |
| *locked* hono-notes-api | hono 5.0 | changed | no, ordinary work |
| *locked* stable-click-greet | click | stable | no |

Each task has two reference answers. `ref/good` must pass the hidden check. `ref/oldstyle` is what old knowledge gives: it must
fail on affected tasks and pass on ordinary ones. `node eval/run.mjs validate` proves this without any model.

## Known limits, stated up front
- The same author wrote the tasks and the notes. Notes follow the rule in `docs/DESIGN.md` (what the guide calls silent), but this is
  not a blind test. The locked tasks are only "unseen by tuning".
- 5 of 8 development tasks were chosen because a change affects them. The report therefore shows affected, ordinary and stable tasks apart.
- 8 tasks are few. Results describe these tasks, not all libraries.
- The prompts state the wanted result in full but never mention that a library changed.

## How runs are kept fair
Fresh folder with the real lock file and installed packages, seeded mixed order, no user settings, no other plugins or MCP servers, web tools
off on all sides, same model. Output is `stream-json`: its last line is the same object `--output-format json` gives, and the
rest shows whether the hook really ran.
