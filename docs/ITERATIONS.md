# Joining tests: what was tried, what stayed

Plan and keep rules were committed before the runs (`eval/DEV.md`). Raw results: `eval/results/`. Two or three runs per cell are few, so every "kept" here is a best guess. Only the final exam counts as proof.

## A. The double work (Sonnet, two tasks in Django, 12 runs)
lean-output starts with a search. code-map may have shown the code already, and it also brought its own four lines about cost.

| Side | Finished | Cost |
|---|---|---|
| everything as shipped | 4/4 | $0.632 |
| plus one sentence: skip the first search when the map shows the lines | 4/4 | $0.553 |
| **without the map's four lines** | 4/4 | **$0.542** |

**Kept: the version without the four lines.** It is the cheapest, and it is less text. They said the same things as lean-output. The difference is smaller than the luck in it (14% cheaper, range from 52% dearer to 30% cheaper).

## B. Code already shown in a long chat (Haiku, two chats of five requests, 12 chats)
`session.ts` from commit b0ccca3 leaves out code that the chat already has.

| Side | Finished | Cost | Output tokens |
|---|---|---|---|
| sends each piece once | 6/6 | $0.093 | 61,387 |
| **repeats it, as shipped** | 6/6 | **$0.087** | 55,933 |

**Dropped.** It sends fewer characters, but the real cost did not fall. Cached text is cheap. The part is gone from the code.

*A counting mistake, fixed for both sides:* a continued chat reports its cost so far, and the runner had added these numbers up. Wrong: $0.260 against $0.240. Right: the numbers above. The order did not change. The old numbers are still in `eval/results/b.jsonl` as `cost_summed_wrongly`.

## D. Extra lines for the small profile (Haiku, six tasks of plan-check, 24 runs)

| Side | Finished | Cost per run |
|---|---|---|
| **plan-check alone** | **11/12** | $0.0075 |
| plan-check + four lean-output lines + memory sentence | 9/12 | $0.0082 |

**Dropped: the lean-output lines on Haiku.** More text did not help the small model.

## C. Better tests (Sonnet, two tasks in marshmallow, 8 runs)
One line added to lean-output: "When you add tests, give every rule in the request its own assert, with its edge case."

| Side | Finished | Cost | Planted bugs caught |
|---|---|---|---|
| lean-output as it is | 4/4 | $0.584 | 22/26 |
| with the line | 4/4 | $0.641 | **26/26** |

**Dropped, by the rule set before.** It works: every bug was caught. But it costs 9.8% more, and the limit was 3%. If you want better tests, write this line in your own CLAUDE.md.

## E. The memory sentence on Haiku (two small tasks with a rule in the request, 12 runs)

| Side | Finished | Cost | Saved the rule |
|---|---|---|---|
| without the sentence | 6/6 | $0.039 | 1/6 |
| **with it** | 6/6 | $0.044 | **6/6** |

**Kept.** Saving takes about two more steps, which is 14% more on jobs this small (a tenth of a cent per run).

## G. Five ideas from the most expensive runs, one tried (Sonnet, 4 runs)
The list is in `eval/DEV.md`. Tried: "Think in a few short notes ... Do not write code or compare wordings while thinking." It aims at thinking, half of all output.

| Side | Finished | Cost |
|---|---|---|
| same text without the line (rows of A and C) | 4/4 | $0.756 |
| with the line | 4/4 | $0.776 |

**Dropped.** No saving.

## F. A failed edit that sends the whole script again (Haiku, standard profile, 12 chats)
Line tried: "An edit script writes every edit that fits and prints the ones that do not. Then send only those again, never the whole script."

| Side | Finished | Cost |
|---|---|---|
| as it is | 6/6 | $0.080 |
| with the line | 6/6 | $0.074 |

**Dropped, against the letter of my own keep rule.** The rule said: keep if the mean cost is lower, and it is 6.5% lower (range 7% dearer to 18% cheaper).
But no edit script failed in any of the 12 chats, so the line had nothing to repair and the 6.5% cannot come from it. It would also change lean-output's rules, where every rewrite so far was worse, and it was tried only on Haiku, which does not use these rules in the product.

## Two things to know
- The details of F and G were written into `eval/DEV.md` before their runs, but committed after the runs had started. The keep rule itself was committed before all rounds.
- Runs used: Sonnet 24 of 24, Haiku 60 of 60. On top came 4 tiny Haiku runs to test the runner and a few one-line calls to see what the hooks receive.

## Found on the way: many builders at once
When the index was not ready, every question started its own full index build. Twelve questions in the same second then gave "database is locked" and seven silent answers.
Now one builder works at a time (a small lock file that does not count when its owner is gone). Fixed before the exam version was frozen.
Still slow: twelve questions in the same second right after an edit took up to 8 s on 4 cores. Four at once stay under 5 s. After 10 s Claude Code goes on without the map.

## After the final exam
The plugin with all parts cost $1.951, lean-output alone $1.948 (Sonnet, 16 runs each). By the rule written before the runs, lean-output alone became the default there. See `eval/FROZEN.md`.
