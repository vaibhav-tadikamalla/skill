# Final improvement round: plan, written before any run

Today's version: 0.2.0, commit 6558b40 (local tag `lean-output-v0.2.0`; GitHub refused the tag push from this session). It stays shipped unless the new one passes.

## Pass rule (decided before the first run)
The new version passes the exam only if all of these hold. Sides: plain, `old+400` (today), `new+400`, ponytail. 5 tasks in `final/`, Sonnet, 2 runs each, 40 runs.
1. It passes at least as many tasks as plain.
2. Its test quality is at least that of today's version: planted faults caught by the run's own tests (`quality.py`), all runs of e1-e4 added up. 33 faults, so 66 per side.
3. It is cheaper than today's version and cheaper than ponytail, and both 90% intervals are fully below zero. If one is not, we write "no clear difference" and it does not pass.
The goal of 40% against plain is reported on its own. Behaviour the task does not name (12 probes, 24 per side), added test lines and reply length are reported too, but do not decide.
The `e` tasks are not used for development. No check changes after the first exam run.

## Exam projects, not used before
marshmallow (MIT, af53a62) and express (MIT, 2b40687). `selftest.py` shows that each check fails on the untouched project and passes on our reference solution. `quality.py --selftest` shows that the given tests see none of the planted faults.

## What recorded runs say (no new runs; w2, per run of today's version, $0.193)
First request $0.030, later cache writes $0.080, cache reads $0.020, output $0.063 (of it 2.4k thinking tokens).
With our rules Claude never used Read on a whole file or `cat` on a big one in w2. What is left: 0.8 outputs over 300 lines per run, all from `sed -n` with many ranges. So a hook that only looks at Read and cat would never act for us on Sonnet.

## Five ideas not tried here, ranked by expected gain
| # | Idea | Expected gain for us | Try? |
|---|---|---|---|
| 1 | Cache writes at the 5-minute price (`promptCacheTtl: "5m"`). The runs paid the 1-hour price: 4.0 instead of 2.5 per million. | about -21%, but a pause over 5 minutes writes the whole chat again | yes, by calculation and a live test of a pause |
| 2 | One line that asks for short thinking | about -5% | yes |
| 3 | Small edits instead of scripts that repeat old code | about -3% | no |
| 4 | Remove rarely used tools from the start | 2 to 5%, but takes features away | no |
| 5 | Fold long comments in printed code | about -2% (counted on recorded runs) | no, too small to measure with our budget |

## Development: at most 80 Haiku runs, used tasks r1-r5, 2 runs each
| Round | Sides | Runs |
|---|---|---|
| F1 | old, short (JOIN set), quality (short + test line + reply line), guard (quality + hook) | 40 |
| F2 | think (the best of F1 + idea 2) | 10 |
| long | one chat with 6 requests: 2 before and 2 after a fix, each counted as 6 runs | 24 |
| pause | live test of idea 1 | 2 |

Haiku differs from Sonnet, and 10 runs per side are noisy. So: a change that costs passes goes out, a hook that does not lower the cost goes out, and a rule line stays only if it brings what it was written for.
Hook retries: a second call for the same file or command after the hook acted.

## Notes during the round
- 1 Haiku run was used for a live look at the hook (`dev/probe.py`): Read was narrowed, `cat` was stopped once and ran when sent again. So 77 runs are planned, not 76.
- On recorded w2 runs the hook would act 0.8 times per run of today's version and 2.8 times per plain run (`dev/guard_dry.py`).
- After 20 of the 40 F1 runs: the hook was called on every step but never acted, because Haiku does not print in bulk (`dev/guard_dry.py f1`: 0 per run). On Haiku the side `guard` is a second copy of `quality`. The last batch leaves it out to save runs.
- Same moment: the three short sides cost about a third more than today's version, with many more requests. So the lines about few responses work on Haiku. New plan for F2: `batch` (quality + one line that groups steps, worded so that it does not conflict with plan-check) and `think` (batch + idea 2), 10 runs each.
- To pay for that, the long chat is one run before and one after the fix (12 instead of 24).
- A run stopped by the time limit is counted with its real cache tokens and the mean output of that task, not as $0 (`dev/summary.py`).
- Long chat with today's version (6 requests, Haiku, $0.0177, context 38.6k tokens at the end): Claude's own commands and edits fill more (16.9k characters) than the code it read (10.3k). Largest waste: all edits sit in one script, and when one part fails the whole script with its tests is sent again (requests 2 and 4). Fix to test: `edit` = batch + "Edit and Write calls, not scripts". The hidden check failed on this chat: `resetOption('c')` of a `--no-c` option gives undefined, not true.
- The last runs of F1 only compare `old` and `quality`; `short` is already clearly out. F2 has three sides: batch, edit, think.
- Pause test, first try: the second request failed (no tokens at all), so it is not a result. Resuming without a pause works. The test is repeated.
- Runs are counted like this: task runs 1 each, the long chat 6, each request of the pause test 1. One-word requests that only count start-up tokens are not in the 80. To stay under 80, `think` gets 5 runs.
- F1 (33 runs) and F2 (25 runs), Haiku: every version without the three firm steps makes about twice as many calls and costs more than today's version (quality +19%, batch +38%, edit +27%). "Edit, not scripts" brings no clear gain over batch: out. "Think briefly" is 22% cheaper than batch and passes 5 of 5: stays. The test line brings 227 added test lines against 155: stays.
- Candidate `new` = the three steps in fewer words + think + test line + reply line + "if one edit fails, resend only that one" (the fix for the long chat). It is a bundle; no single change in it was compared on its own after this. Left of the 80: 3 task runs (r1, r3, r5) and the second long chat (6).
- Conflicts with plan-check: step 1 says "relevant files", so reading docs first fits in it; "no more checks" means after the last edit passed, as in plan-check.
- Hook: it never acted on Haiku, so nothing shows that it pays for itself. By the rule above it is deleted before the exam.
- F3 (3 runs): the candidate passed r1 and r3. On r5 the check said "missing test, types or docs", but everything was there: the type test was in a new file and the check only looks in the old one. The check stays as it is; the run counts as not passed. Cost on these three tasks: +27% [+9, +52] against today's version on Haiku.
- Second long chat, with the candidate: $0.0161 against $0.0177 (-9%), commands and edits 12.5k characters against 16.9k. One chat per side, so only a hint. It misses the same hidden check as before.
- 80 of 80 development runs are used.
- Before the first exam run two checks were made less strict, because they asked for more than the task says: e2 accepts new cases in an existing test, e5 accepts new test files. Nothing else in the exam changed.
- The Haiku numbers speak against the candidate on cost. It still goes to the exam: on Sonnet the number of requests was the same with and without our rules, so Haiku may not tell us what Sonnet does. The exam decides.
- **Fault in the exam, found after batch 1 (10 of 40 runs, two of them e5, sides old and ponytail, both "failed"):** one of the five planted bugs in e5 (`lib/utils.js`, the `q` value) is shown by no test of the project, while the task asks for the causes of failing tests. So e5 asks for something the task does not say, on all sides alike. The check is not changed and its score stays the official one. A second score for e5 is reported next to it for every side: all original tests pass and no given test was changed (`dev/e5_second.py`). Decided before the other 30 runs were seen.
- **Fault in the quality scoring, found after the exam:** the first scoring of the 40 runs (commit "Exam: quality scores of 40 runs") is void. Hundreds of express test runs used up all free network ports, so passing tests looked failed, at random, on every side. It was noticed because runs that had passed the exam failed in the scoring. Now every test run has its own private network (`lo.py`) and the script stops when the reference does not pass. Faults, probes and checks are unchanged. No exam run itself had this error.
