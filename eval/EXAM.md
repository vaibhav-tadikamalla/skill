# Final exam: plan and pass rules, written and locked before the first run

**Sides.** Sonnet: `plain`, `lean` (lean-output alone, commit 6558b40: its rules, without its optional skill-list setting), `thrifty` (this plugin, standard profile), `rivals` (Ponytail 5.4.0 together with CodeGraph 1.6.7, each set up as its own installer does it).
Haiku: `plain`, `thrifty` (small profile). Two runs per task and side: 8 tasks x 6 sides x 2 = 96 runs, in batches of 12. Effort medium, same Claude Code version, each run alone in its own room.

**Tasks** (`exam/`), all new, in five open-source projects that no module and no practice task used:

| Task | Project, source files | Language | Kind |
|---|---|---|---|
| e1_find_options | salt, 3,261 | Python | feature |
| e2_salt_reports | salt | Python | three planted bugs, told as user reports |
| e3_async_close | core-js, 3,757 | JavaScript | one fault repeated in many places (a real one, not planted) |
| e4_take_while | core-js | JavaScript | feature |
| e5_reply_vary | fastify, 33 in lib | JavaScript | feature |
| e6_parser_leak | fastify | JavaScript | two planted bugs, told as user reports |
| e7_upload_names | werkzeug, 51 | Python | one vague request (one planted bug) |
| e8_sql_reports | sqlglot, 192 | Python | three planted bugs, told as user reports |

**A task is finished** when the hidden check passes: it runs the finished project, never reads the style of the code. Each check was proven on the untouched project (must fail), on at least one wrong solution (must fail)
and on two different right solutions (must pass): `python3 verify.py exam`. A run that ends by its time limit (15 minutes) or its cost limit ($3) is not finished. A run killed by its time limit sends no bill, so its cost is counted from its log (marked `cost_from_log`; on the 8 runs of round C this count was 1% to 9% above the real bill). Runs stopped by a usage limit or a server fault are not results and are done again.

**Test quality.** The tests a run wrote are put on our reference solution, then each of 35 small bugs goes in, one at a time (`quality.py`). A bug is caught when a test that passed now fails. The tests that come with each task catch none of the 35. Two runs per task: 70 per side.

**Cost** is what Claude Code reports for a run in dollars. The saving is 1 minus (sum of side A / sum of side B). The range (95%) comes from drawing the 8 tasks again 20,000 times, and for each drawn task one of its runs per side at random, twice.
"Range below zero" means: the whole range says cheaper.

**PASS, all on Sonnet**
1. thrifty finishes at least as many as plain and as the rivals.
2. It costs at least 30% less than plain and at least 10% less than the rivals, both ranges fully on the cheaper side.
3. It costs no more than lean alone.
4. Its tests catch at least as many planted bugs as those of the rivals.

If lean alone wins (finishes at least as many and costs less), it becomes the default and the rest optional.

**A separate question, a hint and not a proof:** does Haiku with thrifty finish within one task (two of 16 runs) of plain Sonnet, and at what share of the cost?

The tasks, checks and this file are in `exam/LOCK.sha256`; the runner refuses changed files. If a check is proven wrong, it is fixed for all sides and the scores before and after are shown.
