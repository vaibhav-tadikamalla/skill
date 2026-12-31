# Iterations

| Round | Change | Why | Result | Kept? | Lesson |
|---|---|---|---|---|---|
| 0 | First version, loaded in real runs | prove it works at all | rules followed; filter fired; saved file read without a permission prompt | kept | Node's recursive mkdir hung forever on /proc; first filter was so careful it cut nothing |
| 1 | Short rules v1 + trimming hook, against plain and Ponytail's text (40 runs) | first measurement | -1.5% [-11.6, +9.2], 16/16 passed: no clear difference. Ponytail's text +4.9% (8 runs, unclear) | kept as base | Plain Claude already pipes to `tail`; the hook fired 0 times. 31% of the cost is fixed start-up |
| 2 | Rules v2: three-step workflow, fewer requests, narrow reads (40 runs) | each request re-reads the chat | -8.7% [-15.2, -1.5], 23/24 passed (plain 16/16) | kept | Requests fell from about 6 to 4, but commands doubled in length and thinking grew |
| 3 | Rules v3: plain commands, brief thinking, follow local data handling (40 runs) | output had grown | -11.1% [-17.2, -3.7] against 40 pooled plain runs, 31/32 passed, cheaper on 8/8 tasks | kept | The failure came from our own "no extra checks": Claude explained an error away |
