# Result of lean-output

**Verdict: KEEP the rules. The setting is OPTIONAL: no clear saving on real work.**
On five real coding tasks the shipped version (rules and setting 400) cost **34.9% less** than plain Claude Code, and every run on every side passed.

## Real work, round w2 (the version we ship)

Sonnet, 2 public projects (click, commander.js), 5 tasks, 2 runs each, 40 runs. Hidden checks run code, then the projects' own tests.
Tasks and pass rule were committed before the runs (`eval/REAL.md`). Cost is the list price that Claude Code reports. Ranges are 90%.

| Side | Passed | Cost per finished task |
|---|---|---|
| plain | 10/10 | $0.297 |
| setting 400 only | 10/10 | $0.288 |
| Ponytail (its rule text only) | 10/10 | $0.257 |
| our rules + setting 400 | 10/10 | $0.193 |

| Effect | Cost | Range | Range if the tasks are drawn again too |
|---|---|---|---|
| **Setting alone** (setting against plain) | -2.9% | -7.6 to +2.1: **no clear difference** | -10.5 to +3.6 |
| **Rules alone** (rules + setting against setting) | **-33.0%** | -36.1 to -29.7 | -39.4 to -23.9 |
| **Both** (rules + setting against plain) | **-34.9%** | -38.4 to -31.2 | -41.5 to -27.4 |
| Ponytail against plain | -13.4% | -19.6 to -6.8 | -21.4 to -3.6 |
| Ours against Ponytail | -24.8% | -29.9 to -19.0 | -31.4 to -16.8 |

| Task (passed, cents per run) | plain | setting 400 | Ponytail | ours |
|---|---|---|---|---|
| r1 new feature in click | 2/2, 33.0 | 2/2, 31.2 | 2/2, 28.5 | 2/2, 19.3 |
| r2 four bugs, 47 failing tests | 2/2, 28.0 | 2/2, 25.1 | 2/2, 25.5 | 2/2, 21.8 |
| r3 new option with types and docs | 2/2, 23.7 | 2/2, 25.4 | 2/2, 24.3 | 2/2, 17.5 |
| r4 three user reports, no failing test | 2/2, 21.7 | 2/2, 19.0 | 2/2, 16.0 | 2/2, 11.9 |
| r5 command tree as data | 2/2, 42.1 | 2/2, 43.5 | 2/2, 34.3 | 2/2, 26.3 |

Where our saving comes from: 66% from less text read into the chat, 28% from less writing and thinking, 6% from cheaper re-reading.
The number of requests was the same (7.2 and 7.2).

**Old round w1 (limit 150, no longer shipped, stopped after 19 runs, one run per cell).** Only a hint: setting -5%, rules -44%, both -45%.
Never mixed with w2. Three of its runs were first failed by a wrong check, which favoured our side; the check was corrected before w2 (`eval/REAL.md`).

## What the saving costs you

All runs passed, so the checks cannot show small differences. I looked further, after the plan was fixed, so read this as a hint:

| Mean per run | plain | setting 400 | Ponytail | ours |
|---|---|---|---|---|
| Added lines of tests (r1, r3, r4, r5) | 162 | 152 | 109 | 99 |
| Added lines of source | 88 | 86 | 58 | 66 |
| Final reply, characters | 1,519 | 1,412 | 1,129 | 447 |
| Deeper behaviour the task did not name (r1, r4, r5) | 4/6 | 6/6 | 3/6 | 3/6 |
| Lint and format clean (r3, r4, r5) | 6/6 | 6/6 | 6/6 | 5/6 |

So: **fewer tests, and you hear less about choices and limits.** The last two rows are too small to prove anything.

## Each rule

No rule was switched off alone, so this is evidence from habits and old rounds, not proof.

| Rule | Evidence | Judgement |
|---|---|---|
| Under 60 lines per command, never print whole files, let a command pick | tool output 36,000 characters against 73,000; two thirds of the saving. Still broken 3.7 times per run | **helps most** |
| Send noisy output to a temp log, then search it | part of the same drop; seen in most of our runs | helps, share unknown |
| Smallest change, no unasked features, files or docs | less source, fewer tests, 2,900 fewer output tokens per run (all writing rules together) | helps; may cost some depth |
| As few responses as possible | 7.2 requests with and without. On small Haiku tasks requests fell from about 6 to 4 (round 2), and thinking grew | **does nothing on Sonnet here**; clashes with plan-check |
| One first command; edit and test in one response | every side did the second in 10 of 10 runs; 4.4 against 5.1 calls before the first edit | does almost nothing |
| No further checks or re-reading | test calls 2.7 against 3.0. Without it Claude sometimes ran 31,000 slow extra tests (3 of 4 r2 runs of plain and setting, 0 of 2 of ours): saves minutes, hardly money. **Its first wording caused failures in rounds 3 and 5** | small help, known risk |
| Any error in that run is yours to fix | added after the round 3 failure; no such failure since | protects; keep |
| Follow callers to the entry point | added with it; old task d6 failed without it. No visible effect in w2 | protects; not proven alone |
| Plain commands, act at once | round 3 (changed together with other rules) | unknown |
| Handle odd data like the code around it; never drop validation, security or requested tests | no failure from this in w2 | protects; no cost seen |
| No text between tool calls | 40 characters against 131 per run | **does nothing**; clashes with plan-check |
| Final reply at most three short sentences | about 270 tokens per run, 3% of the saving. One reply in w1 was a single sentence after a large change | **small help, hurts the user** |
| Full answer when an explanation is asked | r2 asked for a list of causes: complete in both runs | works |

No rule was changed after w2, because a changed text would need new runs. What to give up first: `docs/JOIN.md`.

## The setting and skills

10 requests that should start a skill, Haiku, 100 runs. Right skill chosen:

| Limit | Right | First request saves (Haiku) |
|---|---|---|
| 1536 (normal) | 24/40 (60%) | - |
| 700 | 5/10 | not measured alone |
| **400 (shipped)** | 18/30 (60%) | 1,133 tokens |
| 150 (old) | 8/20 (40%) | 1,905 tokens |

400 is not free: `claude-api` was found 4 of 4 times with the normal list and 0 of 3 times with 400. Another skill was found more often (2 of 3 against 0 of 4), which may be luck.
Skills you type by name always work. Since the saving is not clear on real work, leave the setting off if you depend on skills starting by themselves.

## Always-on tokens (measured, first request in an empty folder)

| | Haiku | Sonnet |
|---|---|---|
| plain | 19,868 | 19,673 |
| rules only (after install) | 20,296 (+428) | 20,103 (+430) |
| rules + setting 400 | 19,167 (-701) | 18,968 (-705) |
| rules + setting 150 (old) | 18,391 (-1,477) | 18,194 (-1,479) |

## Older numbers, all small tasks

The -20.5% (Haiku) and -23.9% (Sonnet) from rounds 6, 7 and S1 used **limit 150**. They are not claims about the shipped version.
Without any setting, the rules alone saved 8.6% [4.0 to 12.8] on Haiku. Small tasks with 400 are not tested; expect less than 20% on Haiku.
The old exam tasks are used up and prove nothing now.

## Not tested

- Rules without the setting on real work; the -33% is measured with the setting on both sides
- Small tasks with 400, real work on Haiku, Opus, long chats with many requests, Windows, macOS
- Each rule alone, and the short set in `docs/JOIN.md`
- Together with the other four modules
- Ponytail as a full plugin (only its rule text was used)
- Use by a real person. One author wrote the rules, the tasks and the checks

## Known clashes (read from the other branches, nothing was run together)

| Module | Clash |
|---|---|
| **plan-check** | **Real.** See `docs/JOIN.md` |
| code-map | Overlap. Its map already answers our "first command", so the savings will not add up |
| memory | Its `Memory:` line in the reply may be dropped because of our three-sentence rule |
| live-docs | Its note after an edit asks for a second edit; "no further checks" could make Claude skip it |
| the setting | Shortens the descriptions of all skills, also of future modules. Put "Use when" in the first 400 characters |
