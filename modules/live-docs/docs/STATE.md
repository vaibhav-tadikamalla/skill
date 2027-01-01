# State

**Finished. Verdict: DROP.** See RESULT.md and JOIN.md.

- Round 1 and 2 (new code, Haiku, 72 runs): plain 36/36, live-docs 36/36.
- Need check for upgrades (plain only, 24 runs): Haiku 11/12, Sonnet 12/12. The stop rule (85% on both) applied, so the upgrade helper, the
  note-drafting script and the final exam were not built and not run.

**Version before this round:** tag `live-docs-v0.1.0` = commit 1ea3825. The tag could not be pushed from the cloud session (403, only the module branch
is allowed). To add it on GitHub: `git tag -a live-docs-v0.1.0 1ea3825 -m "live-docs 0.1.0" && git push origin live-docs-v0.1.0`

**Check the numbers again**
```
cd modules/live-docs && npm install && npm test
node eval/upgrade.mjs validate --set upgrade
node eval/upgrade.mjs report --round need-haiku,need-sonnet
```
