# thrifty

**A Claude Code plugin that did the same coding work for 43% less money.**

In our final exam on Sonnet it finished 16 of 16 runs, like plain Claude Code, at 56% of the cost. All tasks were new, in five real open-source projects.

![Cost of one task on Sonnet: plain Claude Code $0.216, Ponytail with CodeGraph $0.211, thrifty with all parts on $0.122, thrifty as shipped $0.122. All sides finished 16 of 16.](docs/exam.svg)

## Install in two minutes

You need Claude Code, Node 22 or newer, and git. In Claude Code, type:

```
/plugin install thrifty --marketplace vaibhav-tadikamalla/skill
```

Then type `/clear` and `/thrifty:control`. The first line must say `thrifty is ON`.

*(Until the pull request is merged, use `vaibhav-tadikamalla/skill#product/join` instead.)*

Remove it: `/thrifty:control undo`, then `/plugin uninstall thrifty@thrifty`. It never changes your projects or your Claude settings. Claude Code itself keeps an old copy of any removed plugin for a while and deletes it later.

## What it does

Claude Code sends the whole chat again with every step. thrifty gives Claude a few short rules so that it needs fewer steps: look once, edit once, test once, stop. In the exam that was 5.9 steps per task instead of 8.4.

| Your model | Profile | What runs |
|---|---|---|
| Sonnet and larger | STANDARD | the cost rules (lean-output). You can add the code map and the memory sentence |
| Haiku | SMALL | plan first and check before "done", a code map for projects with 400+ source files, one sentence about saving your rules |

thrifty reads the model from Claude Code. If Claude Code does not say which model runs, thrifty tells you and uses STANDARD.

| Command | What happens |
|---|---|
| `/thrifty:control` | status: what is on, what ran last and why |
| `/thrifty:control standard` / `small` / `auto` | choose the profile |
| `/thrifty:control on map` / `off map` | switch one part (`lean`, `plan`, `map`, `memory`) |
| `/thrifty:control off` / `on` | everything |
| `/thrifty:control undo` | delete its files and switch it off |

No tracking. Nothing leaves your computer. If a part fails, it stays silent and Claude carries on.

## All results

The plan, the tasks, the checks and the pass rules were committed before the first exam run ([plan](eval/EXAM.md), [full report](eval/results/EXAM-REPORT.md)). 96 runs, 8 tasks, 2 runs each. Ranges are 95%.

### Sonnet

| 16 runs each | Finished | Cost | Against plain | Planted bugs its tests caught | Time per run |
|---|---|---|---|---|---|
| plain Claude Code | 16 | $3.45 | | 66 of 70 | 88 s |
| Ponytail + CodeGraph | 16 | $3.38 | 2% cheaper (8% dearer to 10% cheaper) | 63 of 70 | 64 s |
| thrifty, all parts on | 16 | $1.951 | 43% cheaper (33% to 52%) | 67 of 70 | 36 s |
| **thrifty, as shipped** | **16** | **$1.948** | **43% cheaper (34% to 52%)** | 64 of 70 | 34 s |

| Tokens, 16 runs | New input | Written to cache | Read from cache | Output |
|---|---|---|---|---|
| plain | 222 | 517,873 | 3,360,657 | 104,017 |
| Ponytail + CodeGraph | 188 | 556,774 | 3,321,189 | 81,580 |
| thrifty, all parts on | 168 | 286,866 | 2,033,794 | 59,966 |
| thrifty, as shipped | 184 | 274,015 | 2,158,970 | 63,586 |

| Pass rule (for "all parts on") | Result |
|---|---|
| finishes as many as plain and the rivals | yes, all 16 |
| at least 30% cheaper than plain, 10% cheaper than the rivals | yes, 43% and 42% |
| **costs no more than lean-output alone** | **no: $0.003 more** |
| tests catch at least as many bugs as the rivals' | yes, 67 against 63 |

**So our joined plugin failed one of its four rules.** One of its parts, lean-output, was just as good alone. The plan said what to do then: that part is now the default, and the map and the memory sentence are a choice. We changed this after the exam. What Claude gets is byte for byte what the winning side got.

### Haiku

| 16 runs each | Finished | Cost | Planted bugs its tests caught |
|---|---|---|---|
| plain | 16 | $0.397 | 61 of 70 |
| thrifty, small profile | 16 | $0.356, 10% less (1% dearer to 21% cheaper) | 65 of 70 |

Haiku with thrifty finished as many tasks as plain Sonnet, for 10% of the cost. This is a hint, not proof. Plain Haiku did it too, so **the plugin is not the reason**.

### What these numbers do not show

- **Every side finished every task.** So the exam shows lower cost. It can not show that thrifty finishes more, or the same on harder work.
- 8 tasks are few. The saving is there in all 8 (19% to 56%), and stays at 41% without the two best tasks.
- It saved more in small projects (51%) than in large ones (37%).
- Its tests are shorter than plain's (43 lines instead of 77) and caught two bugs fewer. Its replies are short, too.
- Every task was one request in `claude -p`, on Linux. Not tested: long daily use, Opus, Windows, macOS. Tasks were written by the same author as the plugin.
- The two rivals ran together, as the plan asked. In two earlier tests the Ponytail rules alone were 13% and 19% cheaper than plain. We did not test its newest version alone.
- `claude -p` does not tell a plugin which model runs, so the exam set the profile by hand. In a normal window thrifty reads it itself; we checked that separately.

## Optional: cheaper cache, with a catch

On our subscription Claude Code stores the chat in the cache for one hour. That costs $4.00 per million tokens on Sonnet. For five minutes it costs $2.50. You can choose five minutes:

```
CLAUDE_CODE_PROMPT_CACHE_TTL=5m claude
```

**About 21% cheaper in our exam, by calculation only: we did not run it.** The catch: after a pause of more than five minutes the whole chat is paid again. Good for work without pauses, bad when you think or take a break. thrifty never switches this on.

## Repeat the tests

```
cd plugin && npm ci --ignore-scripts && npm run check && npm test && npm run safety && test/install.sh
```
No model and no cost. The exam needs Linux, root, about 3 GB of disk, Python 3.13 and a Claude account (about $11 at list price for the Sonnet part):

```
cd eval && bash setup.sh
python3 verify.py exam                 # proves every check: wrong solutions fail, two right ones pass
python3 run.py --round again-sonnet --set exam --arms plain,lean,thrifty,rivals --reps 2 --model sonnet
python3 quality.py again-sonnet && python3 report.py again-sonnet && python3 luck.py again-sonnet lean plain
```

## More

[The story, and 15 hard questions](docs/STORY.md) · [Try it and tell us](docs/TRY-IT.md) · [What we tried and threw away](docs/ITERATIONS.md) · [Changes after the exam](eval/FROZEN.md)

MIT licence. It contains tree-sitter (MIT); see [THIRD_PARTY.md](plugin/THIRD_PARTY.md).
