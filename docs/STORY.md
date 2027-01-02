# The story of thrifty

## The problem
Claude Code sends the whole chat again with every step. So the number of steps and the amount of text decide the price, more than the size of the change.
Plain Claude Code often takes 8 to 10 steps for a job that needs 4 or 5. There are many plugins that promise to fix this. Few show numbers, and fewer show their bad numbers.
The goal: the same finished work for clearly less money, proven on tasks the plugin had never seen.

## The five parts we started with

| Part | Idea | What its own tests said | In thrifty? |
|---|---|---|---|
| lean-output | nine short rules: look once, edit once, test once, stop | 34.9% and 40.2% cheaper on Sonnet | yes, word for word |
| code-map | find the code you ask about before Claude starts | 25% cheaper in large projects | yes, from 400 source files |
| plan-check | plan first, check before "done" | Haiku finished 88% instead of 56% | yes, on Haiku only |
| memory | one sentence: save corrections and rules | fewer repeated mistakes, not proven | yes, one sentence |
| live-docs | current library docs | plain Claude already did it: 92% and 100% | **no** |

## The big decisions
1. **Two profiles instead of one compromise.** lean-output says "no extra checks". plan-check says "plan and check". Each wins on a different model. Mixing them gives a text that fits neither.
   We tested a mix on Haiku: 9 of 12 tasks finished instead of 11, and it cost more.
2. **Finding out which model runs.** The modules believed the start hook can not know it. That is true only for `claude -p`. A normal window does send it, and a second event tells every change. We checked with real input, not only the docs.
   When the model is missing, thrifty says so and uses the standard profile. It never guesses silently.
3. **One program.** Four events, one file, a fixed order. Two plugins that both speak at the start of a chat can come in any order.
4. **Every failure is silent.** A tool that saves money must never stop the work. If the index is broken, the map says nothing and Claude searches as usual.
5. **Tests before text.** For each round the question, the tasks and the keep rule were written down first. Most ideas lost.
6. **MIT licence.** The largest piece of reused code (tree-sitter) is MIT. MIT lets anyone use the plugin, also at work, as long as the copyright notices stay.

## What failed, and why
- **Sending each piece of code only once in long chats.** It cut the characters a lot, but the bill did not fall (7% higher in our test). Text that is already in the cache is cheap. Characters are not costs.
- **The map's own advice.** Four lines about saving steps. lean-output already said it. Without them the work was not worse, and a little cheaper.
- **A line for better tests.** It worked: 26 of 26 planted bugs caught instead of 22. But it cost 10% more, and our limit was 3%.
- **"Think in short notes."** Thinking is about half of what Claude writes, so this looked like the best idea. It saved nothing.
- **"Send only the failed edits again."** The chats with this line were 6.5% cheaper, but no edit had failed in any of them. So the line can not be the reason, and we did not keep it.
- **live-docs.** Dropped before we started: there was no problem left to solve.
- **Our own mistakes.** The runner added up the price of long chats wrongly. The checker tripped over a file of a rival. Many windows at once each built their own index. All three were found by looking at odd numbers, and all are written down in `ITERATIONS.md` and `eval/FROZEN.md`.

