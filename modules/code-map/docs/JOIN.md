# For the chat that joins the modules

## When to switch it on
On, when all of these are true:
- the folder is a git project in TypeScript, JavaScript or Python;
- it has at least about **400 source files** (built in; change it with `CODE_MAP_MIN_FILES`);
- it is a request about code. The hook decides this itself: it is silent when it finds no code name and no strong word match.

Off: small projects, text work, other languages. `CODE_MAP=off` turns everything off.

## The size where it starts to pay
| Source files | Cost against plain, round 5 | Round 4 |
|---|---|---|
| 26 | silent, no difference | silent, no difference |
| 430 | -13% (-25% to +1%), not proven | 0% (-18% to +23%) |
| 2,649 and 3,054 | **-25% (-34% to -16%)** | **-23% (-35% to -8%)** |

The last exam (Sonnet, 20 runs): **-25% (-28% to -21%)** in projects of 1,837 and 3,645 files, and not slower.
At 931 files a newer build gave -26% (-39% to -9%, 12 runs), but that build is not the shipped one. So 400 is a reasonable
limit, proven from 1,837.

## Largest token cost
| | Tokens |
|---|---|
| at session start, once | 156 (measured) |
| per request, usual | 1,500 to 2,600 (measured on 7 tasks) |
| per request, largest | about 4,300 (estimate: longest answer seen in 291 requests 9,059 characters, at 2.1 characters per token) |
| small project, or nothing found | 0 |

The cost comes again with **each** request that names code. Ten such requests in one chat could add 15,000 to 26,000
tokens. Long chats were not measured with a model. A version that never repeats code was built; it cut six requests in a row from
33,980 to 7,399 characters. It is not shipped, because it was part of the build that lost the exam (commit `b0ccca3`, `src/session.ts`). If the joined plugin has a token limit, test this first.

## Could "find who uses this" help plan-check?
**Yes, it looks useful, but not as the hook works now. Not tested with a model.**

plan-check's rule: find the cause, then read the other code that uses the same part and look for the same fault. I tried
code-map without a model on its task `report-leak`, where the shared part is `ordersFor`:
- Asked for `ordersFor`: one answer shows the function and all three files that use it, with their code. That includes
  `invoice.js`, the second place with the same fault.
- Given the user's bug report: silent. A bug report seldom names the shared function, and Claude only knows it after
  finding the cause. Also, that project has 4 files, where the map is off.

So it must be asked later, by Claude. The command exists: `node dist/cli.mjs ask "ordersFor()"`, run in the project.
Smallest way to try it: in large projects only, add to plan-check's bug line "`... ask <name>` lists everything that uses it".
Measure it on a **large** project: in a small one grep does the same, and plan-check already finishes `report-leak` 6 of 6 times.

**Tried in the last round:** Claude was told at session start about a command that lists all users of a name. It called it in
2 of 38 development runs, and in none of 10 exam runs. So a hint is not enough; plan-check would have to ask for it at the right step.
Also tried: a note after each edit that names similar code elsewhere. Without a model it named every copy in 5 test tasks. It
works only when Claude uses the Edit tool. In the exam Claude edited with scripts, so it never spoke. Not shipped.

## Order and conflicts
- Keep plan-check's lines first. They carry its gain.
- lean-output and code-map's session text say nearly the same (fewer, larger steps). Try the joined plugin **without**
  code-map's session text first: that could save 156 tokens. But in round 4 the map without this text showed no clear
  gain (-4%, -18% to +14%), so measure before removing it.
- lean-output's step 1 asks for a search. In large projects change it to "if the code map has not already shown it".
- code-map and memory both use UserPromptSubmit. They do not depend on each other's order.

## Needs
Node 22.13 or newer and git. Hooks: SessionStart, UserPromptSubmit. `dist/` is complete, no install step. The index is in the
plugin's data folder, not in the project. No network use.
