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

## The final exam
Eight new tasks in five open-source projects, 96 runs, rules written down first. All 96 runs finished their task.

| Sonnet | Cost of 16 runs | Planted bugs caught by its tests |
|---|---|---|
| plain | $3.45 | 66 of 70 |
| Ponytail + CodeGraph | $3.38 | 63 of 70 |
| our plugin, all parts | $1.951 | 67 of 70 |
| lean-output alone | $1.948 | 64 of 70 |

**Our joined plugin passed three rules and failed one.** It had to cost no more than lean-output alone. It cost $0.003 more. That is far inside luck, and it would be easy to call it a draw.
But the rule was written before the runs, and it said what to do: the simple part becomes the default, the rest is a choice. So we did that.
What we learned: savings do not add up. The code map saved 25% on its own. Next to lean-output it saved nothing more, because both remove the same extra steps.

On Haiku the small profile was 10% cheaper, but the range goes from 1% dearer to 21% cheaper. Plain Haiku also finished all 16. So on these tasks plan-check had nothing left to win.

## 15 hard questions

1. **You built a product from five parts and ship mostly one. Was the rest wasted?**
   No. Without the exam we would have shipped more code that does not help. Knowing what to leave out is the result.

2. **Is 43% just luck?**
   Probably not. thrifty was cheaper in 8 of 8 tasks. If only luck decided, that would happen in 1 of 256 cases. The 95% range is 34% to 52%. Without its two best tasks it is still 41%.

3. **All sides finished everything. Was the exam too easy?**
   For telling the sides apart by quality, yes. It proves lower cost at equal success on tasks of this size. With 16 of 16, the true rate could still be as low as about 80%.

4. **Why only 8 tasks and 2 runs?**
   The budget was 96 runs. More tasks would help more than more runs, because tasks differ more than repeats do.

5. **You wrote the plugin, the tasks and the checks. Why should I trust you?**
   Trust the files, not me. Plan, tasks and rules have their own commits before the first run, and a script locks them by checksum. Every check was shown to fail wrong solutions and to pass two different right ones. You can run it all again. An outside exam would still be better.

6. **Did you change anything after the exam?**
   Yes: the default. It now sends exactly the bytes of the side `lean`. We compared them by program. The Haiku profile is the same as in the exam.

7. **Does cheaper mean worse?**
   A little, in one place we can see. Its tests are shorter (43 lines against 77) and caught 64 of 70 planted bugs, plain 66. Replies are short as well. In an older test the gap was larger: 52 against 59 of 66.

8. **Then why not add a line that asks for better tests?**
   We tried. It caught 26 of 26 instead of 22, and cost 10% more. Our limit was 3%. You can put that line in your own CLAUDE.md; it is in `ITERATIONS.md`.

9. **Was the comparison with the rivals fair?**
   Both ran as their makers set them up, and the logs show that both were active. But they ran together, because that was the plan. Each alone may do better: in two older tests Ponytail's rules alone saved 13% and 19%.

10. **Why does a 1,339-character text beat an index of the whole project?**
    The bill follows the number of steps. The text changes how Claude works in every step. The index only helps to find code, and Sonnet already finds code well.

11. **When should I switch the map on?**
    In a large project, when Claude often searches for a long time. Our exam gives no proof that it pays: in the four large tasks it was 1% cheaper, which is nothing.

12. **Could Claude simply do this by itself one day?**
    Yes. Then the plugin is no longer needed. That is why the tests are in the repository: run them again with each new model.

13. **What happens if thrifty breaks?**
    Nothing you notice. Each part is inside a time limit, every error ends silently, and Claude goes on. We tested broken files, hostile names, hostile git settings, damaged state and 60,000 files.
    One known limit: if you replace a folder of your project by a link to another place, the map may show names of functions from there, but not their code.

14. **What did you get wrong on the way?**
    We added up the price of long chats wrongly, and corrected it for both sides. Our checker stumbled over a file of a rival; the two runs were judged from their logs. Two small plans were written before their runs but committed after the start. All of this is written down.

15. **What would you do next?**
    Harder tasks, where plain Claude fails sometimes. Real people for one week (`TRY-IT.md`). Long chats, and Opus. And a second person who writes the tasks.

## Three resume bullets
- Built and shipped an open-source Claude Code plugin (TypeScript, Node 22) that cut the cost of coding tasks by 43% on Sonnet (95% range 34% to 52%) at the same success rate, 16 of 16 runs, in an exam fixed before the first run.
- Designed a repeatable test bench for AI coding agents: 96 isolated runs, 8 tasks in 5 open-source projects and 2 languages, hidden checks proven with wrong and right solutions, and 35 planted bugs to measure test quality.
- Made the decision the data asked for: when the joined modules cost $0.003 more than the simplest one alone, made the simple one the default, and dropped six of eight further ideas after measured tests.
