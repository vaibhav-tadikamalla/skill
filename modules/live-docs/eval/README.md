# Evaluation

**Frozen before the first measured run. Tasks, checks and target are never edited to improve a result.**

## Target
- Changed libraries: at least **10 percentage points** more tasks passed than plain Claude Code.
- Total cost: at most **5% more** than plain. Stable libraries: **no extra cost**.
- It counts only if it holds over repeated rounds. If the difference could be luck (Fisher exact p > 0.05), write "no clear difference".

## Main test (`main/`, added after round 1, frozen before its first run)
Round 1 below hit the ceiling: plain Claude Code passed every task, partly because the prompts named the tricky case. This set asks
the way a developer would and never names it. **The target above is unchanged**, and round 1 stays in every report.

| Task | Library | Group | The change that matters | Covered by our notes? |
|---|---|---|---|---|
| order-summary | polars 2.2 | changed | explode() drops rows with an empty list | yes |
| customers-json | pandas 3.1 | changed | missing text stays nan, so the JSON has NaN | yes |
| compose-services | js-yaml 5.6 | changed | `<<` merges are not applied | yes |
| price-import | bignumber.js 11.2 | changed | a bad number throws | yes |
| build-cli | commander 15.1 | changed | --x with --no-x has no default | yes |
| ticket-report | pandas 3.1 | changed | groupby() leaves out empty categories | **no** |
| upload-limits | js-yaml 5.6 | changed | `5_000_000` stays text | **no** |
| stable-build-order | networkx 3.7 | stable | - | - |
| stable-price-table | tabulate 0.10 | stable | - | - |
| stable-contact-csv | papaparse 5.7 | stable | - | - |

- Chosen from the upgrade guides and spread over libraries. No model was run on them before they were committed.
- Each check passes a right answer and fails a wrong one (`ref/oldstyle` for changed, `ref/wrong` for stable). For the 7 changed tasks the
  old-style answer also passes the same check on the old library version, so the task itself is fair.
- All 7 changed tasks touch a real change. So this measures "how often does Claude fall into these traps", not "how often does a trap
  come up in daily work". Daily work has far fewer.
- The files in the project do not always show the tricky case (for example no order without items). The hidden check does.

Decision rule, set by the owner before the run: plain passes 90% or more on changed libraries: stop, OPTIONAL or DROP. Otherwise, if
live-docs gains 10 points or more: confirm on Sonnet (at most 40 runs). Otherwise: one change, one last round of 40, then the verdict.

## Round 1 tasks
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
