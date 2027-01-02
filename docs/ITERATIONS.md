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
