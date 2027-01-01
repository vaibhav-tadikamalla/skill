# Result of code-map

**Verdict: KEEP, for large projects.** By the rule written before the confirming round. The 20% needed for KEEP was only
just reached (20.2%), so expect 15% to 20%, not more. On small and medium projects no gain is proven.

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
Without that task it is 21 s against 24 s. It happened in rounds 4 and 5, so it may not be chance. Cause unknown.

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
**156** per session, measured on Haiku. 0 in projects with fewer than 60 source files. No tools, no skills.
Each request that names or describes code adds more: 1,500 to 2,600 measured, at most about 4,300 (estimated). All costs above include this.

## Not tested
- Projects between 26 and 430 files, and between 430 and 2,600
- Together with the other four modules
- Repeated runs on Sonnet; any run on Opus
- Long chats. Each task was one request. The map speaks again at each new request, and after Claude edits a file, the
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
