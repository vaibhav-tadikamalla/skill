# Frozen for the final exam

Plugin: commit `b2e3707`, folder `plugin/`. The sides `plain`, `lean`, `thrifty`, `rivals` and the rules are in EXAM.md.

Files (sha256):

```
ec6daafe058c9b48c1b7b3fbcd998cd559d0d75ce6c2c5100da9ada17bcde5a7  dist/thrifty.mjs
ea172c11a42a76cc3a7d927518c5138da699e0fe113441e45ef8db9bd8a5ea5b  rules/lean.md
7c8b616ec255beb9ef5f75f2efc4ff3e4b5fed7013aea8b6d215d673533e9001  hooks/hooks.json
```

## Changes to the test bench after the exam began

1. `run.py`: after a run of `rivals`, CodeGraph's socket in the project broke the checker's copy of it. The runner now deletes the folder `.codegraph` before every check, on all sides.
   No task, check or rule changed. Runs that had finished before this fix were judged from their saved log and patch (`salvage.py`, marked `judged_from_log`), not done again.
