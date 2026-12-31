# Result of the memory module

2026-12-31. Module frozen at commit `52a654a`. Ranges are exact 95% ranges.

## Verdict: OPTIONAL

- It helps clearly with a small model (Haiku).
- With Sonnet it did better than Claude Code's built-in memory in practice and in exam 2, but worse in exam 1, and no exam alone shows a clear difference.
  Sonnet's built-in memory already keeps most corrections. The module's steady gain there is a **fact that changed**.
- The cost limit of 5% is not proven for the final version.

KEEP would need a clear win in an exam and a proven cost. DROP would ignore that the final version repeated no mistake in 16 memory runs.

## Repeated mistakes

A mistake is a failed hidden check on a task that needs the earlier lesson.

| Test | Module | Built-in memory | One sentence | Clear? |
|---|---|---|---|---|
| **Exam 2**, Sonnet, final version, 20 older notes | 0/10 (0 to 31%) | 3/10 (7 to 65%) | not run | no, p = 0.21 |
| **Exam 1**, Sonnet, older version, 20 older notes | **1/3** (1 to 91%) | **0/3** (0 to 71%) | 0/3 | no |
| Practice, Sonnet, older version | 0/24 (0 to 14%) | 6/24 (10 to 47%) | not run | yes, p = 0.022 |
| Practice, Haiku, final list, 20 older notes | 0/6 (0 to 46%) | 5/6 (36 to 100%) | 4/6 (22 to 96%) | against built-in, p = 0.015 |

- **Exam 1 was lost.** The note was saved, but word search did not find it. That is why every new chat now gets the list of all notes.
- **Exam 2:** built-in memory failed `loan-days` twice (a fact that changed) and `problems` once. In `loan-days` it saved nothing and asked the user for the number again.
  That is polite and not wrong code, but the user has to repeat it. Without this task it is 0/8 against 1/8.
- **Practice, Sonnet:** all 6 failures come from two of six tasks. Runs of one task are not independent, so read p with care.
- All counts were made again from the raw logs with `eval/recount.ts`. None changed.
- hippo-memory with its own hooks: 4/6 (22 to 96%), Haiku, one run per task, in a closed room without network and embeddings. That is not its maker's setup.

## Cost

| | Extra tokens in the first request (measured, Haiku) |
|---|---|
| Module, project without notes | 0 |
| Module, 20 notes | about 700 |
| Built-in memory, the same 20 notes | about 920 |

- **Always-on tokens: 0 without notes, about 35 per note, stopped by a fixed budget.** The budget is 800 by a rough count (4 letters = 1 token). By the
  measured ratio that is about 950 real tokens. The first follow-up message adds a request of about 300 tokens (estimated), once per chat.
- Task without memory, exam 2: $0.03669 against $0.03628, +1.1%, only 2 runs per side. An older version: +1.6% (-2.4 to +5.8%).
- **On top of a full built-in memory the final list adds its 700 tokens again. That cost was not measured.** It can pass 5% on short Haiku tasks.

## What is left out when there are too many notes

About 30 notes of usual length fit. Above that, notes that share words with the request go first and the newest fill the rest. The others, mostly older
ones, are left out. Claude reads "(12 more did not fit ...)", and `/memory:notes` tells the user how many. A later message can still bring in a note that
matches it. So the weak point of exam 1 comes back in projects with more than about 30 notes.

## Not tested

- More than 20 notes with a real model (only unit tests), and notes that are weeks old
- One sentence on Sonnet, except for 3 exam runs. **It may do as well there**
- Real projects, real users, other languages than English, corrections that are vague
- A long chat that is compacted (unit test only), and the short reminder for later corrections
- The final version against a hostile file (the older one saved nothing in 8 of 8 chats), Windows and macOS
- All five modules together

## Known clashes with other modules

Found by reading the other branches, not by running them together.

- **plan-check**, only with `PLAN_CHECK=full` or `gate-only`: its Stop hook can make Claude go on after the first answer. The memory module reads only the first answer. If
  Claude writes the `Memory:` line only in the second one, the note is lost.
- **lean-output** asks for short replies. The `Memory:` line is one more line, and Claude may drop it.
- **code-map** also adds text to the user's message. The two texts stand next to each other. The cost adds up.
- **live-docs:** none found.
- **Built-in memory** stays on. A lesson can be in both places, and after a change one of them may be old.
- lean-output (430) and plan-check (275) load at each start, by their own numbers. With 20 notes here that makes about 1,400 tokens.
