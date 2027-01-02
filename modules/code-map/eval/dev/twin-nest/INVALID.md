# This task is not valid

Found on 2 January 2027, after 7 runs of it (plain 2, v1 2, three new builds 1 each; see `results/f1.jsonl`).
The prompt says that the Redis reply goes out without the id of the request. That is not true: `getPublisher` in
`server-redis.ts` adds the id later. So the fault can not be reproduced, and "I could not reproduce it" is a right answer.
The hidden check only sees the missing line, so it failed every side.

The check was not changed. The task counts for no side, and `twin-pipes` takes its place. Its symptom is real in all three places.
