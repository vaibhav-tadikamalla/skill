# v2: rounds and numbers

## X-ray: where v1's money goes (Sonnet, 4 tasks and 2 chats of 6 requests, one run each, 6 of 6 passed, $0.823)
`python3 eval/xray.py xray v1`. The sum of all causes equals the bill of every run to the tenth of a cent. Inside one step, tokens are shared out by text length, so single lines are good to about a tenth of their value.

| Cause | Share of cost = the most it could save |
|---|---|
| edits that Claude writes | 15.8% |
| its own steps (commands, edits, thinking) sent back as history | 14.5% |
| first reads of code | 11.1% |
| thinking | 10.0% |
| **Claude Code's skill list at the start** (2,860 tokens, written new for every chat) | 10.0% |
| Claude Code's own prompt and tools (14,189 tokens, cached reading) | 9.1% |
| search results | 8.2% |
| search and test commands it writes | 6.7% |
| final reply | 3.2% |
| test output | 2.8% |
| other start notes | 2.6% |
| thrifty's own rules | 2.0% |
| **the same unchanged lines read again** | **1.5%** |
| the request itself | 1.1% |
| budget note of the test bench (real users do not have it) | 0.9% |
| other output | 0.3% |
| reading lines again that it wrote itself | 0.1% |
| failed edits | 0 in 6 runs |

**Reading the same file again and again: it hardly happens with v1.** 2,920 tokens in six runs, 1.5% of the cost (0.8% in the chats, at most 3% in one task). Even a perfect fix would save less than the limit of 5%. **Dropped.**

Also under 5% and dropped: reply, test output, other start notes, own rules, failed edits.
Left for bet B: the start text (skill list and own prompt, 19% together), code reads and searches (19%), edits and their echo (30%, but most of that is the work itself), thinking (10%; two tries already failed).

Limits: 6 runs. The chats are continued with `claude -p --resume`, which sends the rules again with each request; a normal window does not. The 14,189 tokens of Claude Code's own start were already in the cache from a run before. For the first chat in an hour they cost $0.057 more.
