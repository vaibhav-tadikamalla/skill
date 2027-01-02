# Joining tests: plan and rules, written before the first run

Budget: 24 Sonnet and 60 Haiku runs. A chat of five requests counts as one run and is reported as a chat. One main change at a time. Effort medium.
Practice tasks: `dev/` (d1 and d2 in django, 3,023 source files; d3 and d4 in marshmallow, 34) and `chat/` (two chats in django). They come from the modules, so they are known
and prove nothing about the final product. That is the job of the exam.

Two runs per cell are few. A kept change is a best guess, not a proof.

| # | Question | Sides | Runs | Keep the change when |
|---|---|---|---|---|
| A | Double work: rules ask for a search that the map already did | `j0` all parts as shipped; `j1` plus one sentence: skip step 1 when the map shows the lines; `j2` without the map's 4-line note | Sonnet, d1 d2, 2 each = 12 | passes as many as `j0` and mean cost is lower. Lowest cost wins |
| B | Repeated code in long chats | `j0` against `rep` (the same, but the map repeats itself) | Haiku, c1 c2, 3 each = 12 chats | passes as many and real cost is lower |
| C | Tests caught fewer planted bugs than plain | winner of A against winner plus one line about tests | Sonnet, d3 d4, 2 each = 8 | at least 3 of 26 more bugs caught, and at most 3% more cost |
| D | Small profile: do lean-output's lines help plan-check? | plan-check alone against plan-check + lines + memory | Haiku, 6 of plan-check's tasks, 2 each = 24 | finishes as many and mean cost is not higher |
| E | Memory sentence on Haiku | small profile with and without it | Haiku, 2 small tasks with a rule in the request, 3 each = 12 | saves the rule more often |
| F | One failed edit sends the whole edit script again | read the logs of A to C first, then one fix | 4 Sonnet, 12 Haiku, shared with G | passes as many and mean cost is lower |
| G | Ten most expensive runs, five new ideas, the best one tried | | | as F |
