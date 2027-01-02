# Review (updated 2027-01-02)

**Forward deployed engineer.** Installed into an empty Claude Code config with the two README commands; it validates and lists as enabled. Setup and its undo are tested, including linked, broken and missing settings files. Not tested: Windows, macOS, very large projects.

**ML engineer.** Same model, effort, tasks and clean environment on all sides; order mixed; private `/tmp` for each run. Tasks and pass rule were committed before the real-work rounds.
Final exam on two new projects: -40.2% [-42.5, -37.5] against plain, same passes; two faults in our own checks were found and are written down in `eval/FINAL.md`. Earlier round: the shipped version uses limit 400: -34.9% [-38.4, -31.2] on real work with Sonnet, 10/10 passed on all sides. All results of rounds 6, 7, S1 and the exam used limit 150 and do not describe the shipped version. The exam is used up and is not proof.
Weak points: five tasks, two runs each; every run passed, so small quality losses stay hidden; one author wrote rules, tasks and checks. One check was wrong in our favour and was corrected before the round that counts (`eval/REAL.md`). Ponytail was compared through its rule text only. The other four tools were not run.

**User.** Final replies are much shorter (447 characters against 1,519) and leave out choices and limits that plain Claude reports. Claude also wrote fewer tests (99 lines against 162), and in the exam they caught 52 of 66 planted faults against 59. A version that repaired this cost 31% more and was not shipped. The setup at 400 hides the `claude-api` skill from Claude's own choice.
Open risk: "no further checks" could hide a mistake; rounds 3 and 5 showed this, and v4 fixed the wording (no failed run with v4 since, 10 real-work runs with limit 400 included).

**Security.** The only hook prints one fixed file and reads nothing from the project. The setup script changes one key in the user's settings, keeps a way back and refuses broken files. No network.
Known gap: the rules make Claude write logs to `/tmp`. On a shared computer other users may be able to read those logs.
