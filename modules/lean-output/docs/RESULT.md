# Result of lean-output

**Verdict: KEEP today's version (0.2.0). The new version failed its exam and is not shipped. The setting stays OPTIONAL.**
On five new tasks in two projects it had never seen, today's version (rules and setting 400) cost **40.2% less** than plain Claude Code and passed as many tasks.

## Final exam (marshmallow and express, not used before)

Sonnet, 5 tasks, 2 runs each, 40 runs. Tasks, checks and pass rule were committed first (`eval/FINAL.md`). Ranges are 90%.

| Side | Passed | Passed, second score for e5 (see below) | Cost per run | Against plain | Range | Range if the tasks are drawn again too |
|---|---|---|---|---|---|---|
| plain | 8/10 | 10/10 | $0.203 | - | - | - |
| **today's version** | 8/10 | 10/10 | **$0.122** | **-40.2%** | -42.5 to -37.5 | -47.2 to -33.1 |
| new version | 8/10 | 10/10 | $0.159 | -21.6% | -25.5 to -17.6 | -29.0 to -11.0 |
| Ponytail (its rule text only) | 8/10 | 10/10 | $0.164 | -19.2% | -22.7 to -15.3 | -23.9 to -11.7 |

| Tokens per run (range) | plain | today | new | Ponytail |
|---|---|---|---|---|
| Input, not cached | 11 (10-11) | 9 (9-10) | 11 (10-11) | 9 (9-10) |
| Written to the cache | 31,724 (29,929-33,467) | 18,204 (17,855-18,548) | 22,391 (21,795-22,927) | 26,726 (25,881-27,533) |
| Read from the cache | 153,918 (139,095-168,741) | 102,623 (98,057-107,108) | 128,461 (119,145-137,300) | 122,052 (112,592-131,571) |
| Output | 6,090 (5,932-6,237) | 3,850 (3,821-3,880) | 5,679 (5,442-5,917) | 4,497 (4,358-4,629) |

| Quality, decided by code | plain | today | new | Ponytail |
|---|---|---|---|---|
| Planted faults caught by the run's own tests | 59/66 | **52/66** | 58/66 | 55/66 |
| Behaviour the task did not name | 23/24 | **21/24** | 20/24 | 23/24 |
| Added test lines (e1-e4) | 142 | 90 | 132 | 96 |
| Final reply, characters (e1-e4) | 1,351 | 354 | 1,266 | 1,121 |

**Pass rule for the new version:** as many tasks as plain: yes. Test quality at least as today: yes, 58 against 52. Clearly cheaper than today and Ponytail: **no**. It costs **30.9% more** than today (+26.4 to +35.6), and against Ponytail there is no clear difference (-3.0%, -6.6 to +0.9). It fails.

So better tests and fuller replies could be had, but they used up almost half of the saving. What today's version costs you: **fewer faults caught by its tests, and short replies.**

**Two faults of ours, both on all sides alike.** (1) One of the five planted bugs in e5 is shown by no test, though the task only asks for causes of failing tests. All 8 runs "failed" on it. The official score stays; the second score counts "everything the tests show is fixed". (2) The first quality scoring was broken by used-up network ports. It was thrown away and repeated (`eval/FINAL.md`).
In e4 every side missed the same three faults about wrong setting values. One likely reason is that those tests are left out when one of their cases disagrees with our reference, so these numbers can be a little low.

## What the development rounds showed (Haiku, 61 task runs, 2 long chats, 6 one-word pause requests, 1 look at the hook)

Cost on used real tasks, against today's version. Counts per side: 10 runs unless stated.

| Change | Cost against today | Passed | Kept? |
|---|---|---|---|
| Short set from `JOIN.md` (6 runs) | about +35% | 5/6 | no |
| Short set + line for tests + line for replies | +19% | 9/10 | lines went into the new version; test lines rose from 155 to 227 |
| Same + soft line "group your steps" | +38% | 6/10 | no |
| Same + "edit with Edit, not with scripts" | +27% | 8/10 | no clear gain |
| Same as the soft line + "think briefly" (5 runs) | +8%, no clear difference; 22% cheaper than without it | 5/5 | went into the new version |
| Hook that stops big prints before they run | never acted in 7 runs | 6/7 | **deleted** |

- **The three firm steps in our rules do work on Haiku:** without them Claude made about twice as many calls. The old claim "does almost nothing" is only true for Sonnet.
- **Hook:** it worked in a live look (one narrowed read, one stop, then the repeat ran) and survived broken input. But Haiku never prints in bulk, and it was not tried on Sonnet. On recorded Sonnet runs it would have acted 0.8 times per run. Nothing shows that it pays for itself, so it is out. Retries caused in real work: not measured, it never acted.
- **Long chat, 6 requests:** with our rules, Claude's own commands and edits fill the chat more (16,900 characters) than the code it reads (10,300). Largest waste: one script with all edits, sent again when one part fails. With the new version the chat cost 9% less, one chat per side, so only a hint. Both chats missed the same hidden check.

## An option that saves about 22% more, with a catch (not shipped)

On this subscription Claude Code writes the chat to the cache at the 1-hour price, 4.0 instead of 2.5 dollars per million tokens (Sonnet). With `CLAUDE_CODE_PROMPT_CACHE_TTL=5m` the exam runs would have cost about 22% less. This is **calculated from the exam's token counts, not run**, and helps every side alike.
The catch, tested live with Haiku: after a pause of 5.5 minutes the chat part was written and paid again in full. So use it only for work without pauses, for example unattended runs.

## Real work, round w2 (the same version, older tasks)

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
| As few responses as possible | 7.2 requests with and without on Sonnet. On Haiku real work, versions without the firm steps made about twice as many calls and cost 19 to 38% more (F1, F2) | **works on Haiku**, unclear on Sonnet; clashes with plan-check |
| One first command; edit and test in one response | every side did the second in 10 of 10 runs; 4.4 against 5.1 calls before the first edit | almost nothing on Sonnet; part of what works on Haiku |
| No further checks or re-reading | test calls 2.7 against 3.0. Without it Claude sometimes ran 31,000 slow extra tests (3 of 4 r2 runs of plain and setting, 0 of 2 of ours): saves minutes, hardly money. **Its first wording caused failures in rounds 3 and 5** | small help, known risk |
| Any error in that run is yours to fix | added after the round 3 failure; no such failure since | protects; keep |
| Follow callers to the entry point | added with it; old task d6 failed without it. No visible effect in w2 | protects; not proven alone |
| Plain commands, act at once | round 3 (changed together with other rules) | unknown |
| Handle odd data like the code around it; never drop validation, security or requested tests | no failure from this in w2 | protects; no cost seen |
| No text between tool calls | 40 characters against 131 per run | **does nothing**; clashes with plan-check |
| Final reply at most three short sentences | about 270 tokens per run, 3% of the saving. One reply in w1 was a single sentence after a large change | **small help, hurts the user** |
| Full answer when an explanation is asked | r2 asked for a list of causes: complete in both runs | works |

The shipped text is the same as in w2. The one changed text that was tested, the new version, lost the exam. Advice for joining: `docs/JOIN.md`.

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
- Small tasks with 400, Opus, Windows, macOS. Plain Claude on real work with Haiku. Long chats: one per side only, and not against plain
- Each rule alone. Why the new version costs more on Sonnet: its parts were not tested apart there
- The 5-minute cache price on real tasks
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
