# Result of the memory module

2027-01-01. Ranges are exact 95% ranges for mistakes and bootstrap 95% ranges for tokens and cost.

## Verdict: OPTIONAL, and now only one sentence

The module is now one hook that prints one sentence at the start of a chat: save corrections, rules and facts to Claude Code's own memory.
In the last round it did as well on Sonnet as our own note system (version 1, commit `fa58e2c`, 1,900 lines more). The rule fixed before running
was: if one sentence does as well, ship it and stop.

## The deciding round (23)

Sonnet, 20 older notes, 4 practice tasks, 2 repeats, 48 chats. Recounted from the raw logs.

| | One sentence (shipped) | Version 1 | Built-in memory alone |
|---|---|---|---|
| Repeated mistakes | 0/8 (0 to 37%) | 0/8 (0 to 37%) | 2/8 (3 to 65%) |
| Extra tokens in the first request | about 62 (57 to 72) | its own list, about 700 on Haiku with 20 notes | 0 |
| Last chat: new input | 7 (6 to 9) | 6 (6 to 7) | 6 (6 to 7) |
| Last chat: written to cache | 7,217 (6,949 to 7,480) | 6,827 (6,617 to 7,027) | 7,054 (6,790 to 7,334) |
| Last chat: read from cache | 82,970 (70,271 to 98,791) | 69,843 (66,640 to 75,978) | 70,221 (67,045 to 76,427) |
| Last chat: output | 877 (645 to 1,088) | 793 (596 to 982) | 797 (563 to 1,062) |
| Last chat: cost | $0.0460 (0.0415 to 0.0505) | $0.0422 (0.0393 to 0.0448) | $0.0432 (0.0397 to 0.0475) |
| All chats, mean cost | $0.1194 | $0.1105 | $0.1140 |

- **No difference here is clear.** One sentence against built-in memory: p = 0.47. Both built-in failures are one task, `exam2-loan-days`, a fact that changed.
- Version 1 ran with an empty built-in memory, so its tokens look lower than a real user would see.
- One sentence looks a little dearer per chat than version 1 (the ranges overlap): Claude opens the note files it finds.

## The pass rule of this round

| Rule | One sentence |
|---|---|
| At most half the repeated mistakes of built-in memory | 0/8 against 2/8: right direction, not proven |
| At most 350 extra tokens | **met**, about 62 |
| At most 5% extra cost when no memory is needed | **not proven.** Only one Sonnet run per side exists (exam 1): $0.0436 against $0.0385 |

The final exam of this round was not written and not run, because the round stopped at step 1.

## What got worse by going simple

- **Haiku: version 1 is clearly better there.** With 20 older notes, one sentence repeated 11/24 mistakes against 7/42 (rounds 8 to 16), and 4/6 against 0/6
  for the last list (round 21).
- No cleaning of keys, emails and phone numbers before saving, no check for hostile text, no `/memory:notes` command, no history. Claude Code's `/memory` shows and
  edits its own notes. They are plain files.
- It needs Claude Code's built-in memory to be on.

## Earlier tests of version 1

| Test | Version 1 | Built-in memory | One sentence |
|---|---|---|---|
| Exam 2, Sonnet | 0/10 (0 to 31%) | 3/10 (7 to 65%) | not run |
| Exam 1, Sonnet, before the list of all notes. **Lost** | 1/3 (1 to 91%) | 0/3 (0 to 71%) | 0/3 |
| Practice, Sonnet (rounds 17 to 20) | 0/24 (0 to 14%) | 6/24 (10 to 47%) | not run |
| Practice, Haiku, 20 notes (round 21) | 0/6 (0 to 46%) | 5/6 (36 to 100%) | 4/6 (22 to 96%) |
| hippo-memory, same tasks, closed room | 4/6 (22 to 96%) | | |

## Not tested

- The sentence in a locked exam of its own (only 3 runs in exam 1), with more than 20 notes, or with notes that are weeks old
- Extra cost when no memory is needed, with enough runs
- Steps 2 to 8 of the final round: no double facts, smaller notes, 100 notes, doubtful old facts, own ideas, the 60-note exam
- Hostile files and secrets with the sentence: what Claude then saves was not checked
- Real projects, other languages, Windows (the hook runs `echo`, which is a program on macOS and Linux), all five modules together
