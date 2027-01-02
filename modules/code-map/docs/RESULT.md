# Result of code-map

**Verdict: KEEP, for large projects.** A last improvement round was run on 2 January 2027. The new version lost its exam,
so the version from before that round is still the shipped one (commit `07bbccb`), with one change: it is now silent below 400 source files.

## The last exam
5 new tasks in 2 large projects not used before (typeorm, 3,645 files; ansible, 1,837), Sonnet, 2 runs for each task and side, 40 runs.
Tasks, checks and the pass rule (`eval/FINAL.md`) were committed before any run. Raw rows: `eval/results/final.jsonl`.

| | Plain | **Shipped version** | New version | CodeGraph |
|---|---|---|---|---|
| tasks passed | 10/10 | 10/10 | 10/10 | 10/10 |
| cost per passed task | $0.145 | **$0.109** | $0.128 | $0.172 |
| cost against plain | | **-25% (-28% to -21%)** | -12% (-17% to -7%) | +18% (+11% to +26%) |
| mean time | 74 s (64 to 84) | 45 s (37 to 53) | 44 s (39 to 50) | 50 s (44 to 56) |
| output tokens | 3,832 (3,674 to 3,990) | 2,886 (2,760 to 3,008) | 3,181 (3,099 to 3,261) | 3,588 (3,458 to 3,717) |
| new cached tokens | 22,262 (21,121 to 23,293) | 17,402 (17,126 to 17,680) | 20,386 (19,581 to 21,168) | 29,294 (27,205 to 31,444) |
| tokens read from cache | 177,196 (166,741 to 187,616) | 109,385 (104,157 to 114,573) | 140,930 (129,779 to 152,081) | 188,629 (179,184 to 198,453) |
| input tokens, not cached | 14 (14 to 15) | 10 (9 to 10) | 12 (11 to 12) | 12 (12 to 13) |

Ranges are 90%, from resampling runs within a task. With only 2 runs in each cell they are too narrow: read them as a guide.

| Pass rule for the new version | |
|---|---|
| passes at least as many as every other side | yes, all 10/10 |
| cheaper than plain | yes |
| cheaper than the version before | **no: 16% dearer (12% to 21%)** |
| time at most 10% above plain | yes, 40% below |

- The goal of 30% cheaper was **not reached**. The shipped version stays at 25%.
- "More complete changes" was **not shown**: every side passed every exam task, also the four about completeness.
- CodeGraph ran offline with telemetry off. The cost and time of building its index, and ours, are not counted.

## Why the smaller map lost
The new version sent 44% less text (2,855 characters instead of 5,108 on average). With the shipped version Claude could write the whole
change in its first step, because all lines to change were in the map. The smaller map gave tests and imports as line numbers only and
cut long functions, so Claude had to read them again. One more step costs more than the tokens saved.
The worst task, `callers-typeorm`: 6.7 cents shipped, 11.2 cents new. Details of every change: `ITERATIONS.md`.

## The slow task
The long Django suite is started again about as often without the module (2.25 times a run) as with it (2.38), in all rounds before this one.
The slowness in round 5 was mostly chance, plus one habit of both sides: the result line was cut off by `| tail`, so the suite ran again.
Advice to keep the output in a file gave 1.2 suite runs (5 runs of two new builds) against 1.5 for plain (2 runs): too few runs to prove it.
The advice is **not** in the shipped version, because the build that held it lost. In the exam the shipped version was not slower than plain.

## Project size
One project of 931 files (sphinx), 2 tasks, 3 runs a side, Haiku: -26% (-39% to -9%), 6/6 passed on both sides, 58 s against 105 s.
This was measured with a **new** build, not with the shipped version. The limit is 400 files, as asked; the shipped version itself was not tested at 931.

# Earlier rounds
## Real numbers
The module was frozen and the rule committed before round 5. Only that round counts: 40 runs on Haiku, hidden checks that
run code, plain Claude Code and the module in the same round. Ranges are 90%.

| Projects | Tasks passed, plain | Tasks passed, module | Cost per finished task | Mean clock time |
|---|---|---|---|---|
| small (26 files) | 2/2 | 2/2 | -3% (-12% to +10%), no clear difference | 16 s to 19 s |
| medium (430 files) | 7/7 | 7/7 | -9% (-19% to +3%), no clear difference | 30 s to 29 s |
| large (2,649 and 3,054 files) | 11/11 | 11/11 | **-25% (-32% to -15%)** | 49 s to 82 s |
| medium and large | 18/18 | 18/18 | **-20% (-27% to -13%)** | 41 s to 61 s |

**Exam** (4 locked tasks, Sonnet, once per side): both 4/4, cost -15%, cheaper in each task. One run each, so no range.

**It does not finish more tasks.** It makes them cheaper.

**Clock time is worse on average.** One task causes it: Claude reran a 70-second test suite more often with the module.
Without that task it is 21 s against 24 s. It happened in rounds 4 and 5, so it may not be chance. See "The slow task" above for what was found later.

## Do not trust one good round
| Against plain, medium and large, same-task cost | Round 1 | Round 2 | Round 3 | Round 4 | Round 5 |
|---|---|---|---|---|---|
| hint alone | | **-23%** | **+4%** | | |
| map with places only | -9% | -8% | | | |
| hint and map with places | | | -9% | | |
| hint and map with code (this module) | | | | -16% | -21% |

The same hint text was 23% cheaper in round 2 and 4% dearer in round 3. Round 2 even had a range without zero. The
module's gain was seen in two rounds and in the exam, and the second round was judged by a rule fixed in advance.

## The faulty check
One hidden check failed correct answers that also tested the old call style. The corrected check was proven on 2 right and 4
wrong solutions, then used on all 20 saved answers for that task from rounds 1 to 4, rebuilt from their logs.
Passed before and after: plain 2 and 7 of 7; our versions 8 and 12 of 12; codegraph 0 and 1 of 1. The mistake had hurt plain Claude most.

Round 4 both ways (hint and new map against plain, medium and large):

| | Plain | Module | Cost per finished task |
|---|---|---|---|
| first check | 12/14 | 14/14 | -28% (-34% to -21%) |
| corrected check | 14/14 | 14/14 | **-16% (-23% to -8%)** |

## Safety, tested without a model (`eval/safety.mjs`)
34 cases, all pass: wrong and hostile file names, links out of the project, files edited, moved and deleted after indexing,
10 kinds of broken files, damaged index, no git, hostile git settings, 50,000 files.
- Slowest answer 0.9 s, or 1.2 s with four at once. In every failure it is silent and Claude works as usual.
- 50,000 (tiny) files: silent at first, ready after about 7 s in the background.
- Code shown against the file on disk: 0 different in 8,480 lines.
- One hole was found and closed after the exam: an edit that kept the size and put back the exact old date showed an old
  first line. Answers to all measured prompts are identical before and after this fix.

## Always-on tokens
**156** per session, measured on Haiku. 0 in projects with fewer than 400 source files. No tools, no skills.
Each request that names or describes code adds more: 1,500 to 2,600 measured, at most about 4,300 (estimated). All costs above include this.

## Not tested
- Projects between 26 and 430 files. Between 430 and 1,837 only a new build was tested, at 931
- Waking up in a fresh clone: for about 2 seconds after the files were written the map can be silent in projects over 300 files
- Together with the other four modules
- Any run on Opus
- Long chats with a model. Each task was one request. Without a model: six requests in a row about the same code send 33,980 characters, much of it repeated (`eval/chat.mjs`). The map speaks again at each new request, and after Claude edits a file, the
  code shown earlier in the chat is old
- Claude Code with subagents: they were off for both sides
- Private code. These projects are public, and the model may know parts of them
- Windows and macOS. Only Linux was used
- Large changes of branch during a chat; a week of real use

One author wrote the module, the tasks and the checks.

## Known clashes with other modules
Found by reading their branches. Nothing was run together.

| Module | Clash |
|---|---|
| lean-output | **Overlap.** Both tell Claude to take fewer, larger steps. The savings will not simply add up. Its rule "First: one short Bash command that shows the relevant files" asks for a search the map has already done |
| plan-check | No contradiction. See JOIN.md: the map can help its "same fault" rule |
| memory | Both add text to the user's message. The token costs add up |
| live-docs | None seen |
