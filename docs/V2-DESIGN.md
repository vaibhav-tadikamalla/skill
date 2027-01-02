# v2 design: three bets

Written and committed before the first run of any bet. Sides in every round: the same 8 tasks of `eval/hard`, one run each at first, a second run only for a version that looks like a winner.

## What the numbers so far say
- Haiku costs a twentieth to a tenth of Sonnet for every kind of token. Plain Haiku did 24 of 24 old exam tasks for a ninth of plain Sonnet's price. So v1's 43% is small next to the choice of model.
- On the hard tasks Haiku's failures were **silent**: it said "done", its own tests passed, and the answer was wrong (h1: a rule that stood only in the contributor guide; h8: fixed what the user suspected, not the cause, and edited an old test to fit). Tests alone can not catch this. Something has to look at the finished change.
- What is already built in: `/model opusplan` (a dear model plans, a cheaper one builds), helpers with their own `model:`. Nothing built in lets the cheap model work and a strong one check. The advisor tool, which came nearest, is switched off on 5 January 2027.

## Bet A: cheap first
| Option | How | Cost per task, estimated | Weak point |
|---|---|---|---|
| A1 code checks only | Haiku works; if the last tests failed or no test ran after the last edit, it is sent back | $0.02 | blind to silent failures |
| A2 Haiku reviews | A1, and a fresh Haiku reads request, written rules and change | $0.025 | same blind spots as the writer |
| **A3 Sonnet reviews** | A1, and one Sonnet call **without tools** reads request, written rules, change and the callers that code finds; Haiku checks and repairs each fault | $0.04 to 0.06 | sees only what it is shown |
| A4 Sonnet plans, Haiku builds | one Sonnet helper explores and plans, then Haiku | $0.10 to 0.15 | Sonnet pays for exploring (a fifth of v1's bill) before anything is known to be hard |
| A5 Sonnet takes over in the same chat | as rescue only | $0.10 to 0.25 | the whole chat is written again at Sonnet's price |

**Simplest version: A3**, as one Claude Code mod (one file, no process per step). `turn.step` sends the main chat's steps to Haiku. When Haiku wants to finish after an edit, the mod puts one call of its own tool in place, so the check can not be forgotten. The reviewer may name at most 5 faults, each with a case that shows it, or say OK. At most 2 reviews. A5 is the last way out: tests still red, or the review says "start again".
Cheaper than a helper because there is no start text (17,000 tokens), no exploring and one answer.

**Code, not a model, decides the way.** Never cheap: security, login, payments, deleting data, moving data, and work that can not be checked (no tests in the project). Questions and reviews also stay with the user's model. The user's own words for a model always win.
**Largest possible gain:** 70 to 80% against v1. **Killed if** it saves under 15% against v1 or finishes fewer tasks.
**Measured:** silent failures before and after the review, false alarms of the reviewer, repairs, every token of every model (`modelUsage`).

## Bet B: less new text
Only causes over 5% count: skill list 10%, edits 16% and their echo, reads and searches 19%.
- B1 the skill list: send names with short descriptions. Found earlier: under 150 characters Claude finds skills less often (8 of 20 against 24 of 40). So not by cutting. Largest gain 10%, and a loss in quality is already measured. **Not tried.**
- B2 code reads: show the code before it is asked for. This is v1's map (only from 400 files on); smaller maps already failed. **Not tried again.**
- B3 tools that are never used in a chat, kept out of the start text: 14,189 tokens, cached, 9%. Only possible by taking tools away from the user.
- **B4 one edit call for many places.** Echo of edits and commands: 14%; best case a third of it, 5%.
**Honest view:** with Haiku as the worker all of these shrink to a tenth in dollars; what is left is the reviewer's text. So bet B becomes: **send the reviewer less** (only changed code, its callers and the rules that can bear on it). **Killed if** under 8%.

## Bet C: better work
C1 the known line "give every rule in the request its own assert, with its edge case" (26 of 26 bugs against 22, for 9.8% more on Sonnet; on Haiku that is a fifth of a cent). C2 the review also gets the written rules of the project and the callers that were not changed; both are found by code. C3 code signs of weak work: an old test was changed, no test was added, a changed name is used in a file that was not touched. They go to the reviewer as facts.
**Killed if** it costs over 10% more and finds nothing more.

## Strongest free rivals
| Rival | What it does | What we learn |
|---|---|---|
| `2389-research/thrifty` (another plugin with the same name; only its public summary was read) | Sonnet plans, Haiku builds, Sonnet repairs on failure | A4; silent failures pass |
| claude-code-router 3.1.6 (MIT, a local gateway; README read) | sends whole kinds of requests to other models through a local server | needs own keys; no check of the result |
| `@metaharness/router` 0.4.1 (MIT, code read) | nearest earlier requests vote for the cheapest model that was good enough | needs data first. We save ours: `eval/results/routes.jsonl` |
| Ponytail 5.4, CodeGraph 1.6 (on v1's bench) | shorter code; a code index | v1's exam: both dearer than v1 |

## What would show that this is wrong
If plain Haiku passes as many of the 8 tasks as A3, the review is waste and the product is one line: "use Haiku". That side runs in every round.
