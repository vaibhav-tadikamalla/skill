# Try thrifty in 10 minutes

Thank you for helping. You need Claude Code, Node 22 or newer, and a project you work on.

## 1. Install (two minutes)
In Claude Code:
```
/plugin install thrifty --marketplace vaibhav-tadikamalla/skill
```
(Until the pull request is merged: `vaibhav-tadikamalla/skill#product/join`.) Agree when it asks, then type `/clear`.

## 2. Check that it runs
```
/thrifty:control
```
The first line must say `thrifty is ON`. Under "What ran last" you see what it did and why.

## 3. Use it for three real tasks
Work as always. Good first tasks: a small bug, a new option, a question about your code.
At the end of each task type `/cost` and write the number down.

## 4. Compare
```
/thrifty:control off
```
Type `/clear`, do three tasks of the same size, and write down `/cost` again. Then `/thrifty:control on`.
Three tasks are not proof, one chat can cost twice as much as the next by luck. Your feeling about the answers matters just as much.

## 5. Remove it, if you like
`/thrifty:control undo` deletes its files, then `/plugin uninstall thrifty@thrifty`.

## Five questions
1. What did you ask Claude to do, and did it finish?
2. Was an answer too short, or was something left out that you had asked for?
3. What did the three tasks cost with thrifty, and what without?
4. Did anything surprise you or get in your way?
5. Would you keep it on? Why, or why not?

Please do not send code or anything private. The answers and the numbers are enough.
