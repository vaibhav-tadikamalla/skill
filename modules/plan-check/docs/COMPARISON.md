# Comparison of the five source projects

Read at the commits pinned in `scripts/fetch-sources.sh`. Judged from the code and prompt files, not the READMEs.
"missing" means I searched for it and did not find it. I read the parts that bear on planning and checking, not whole repositories.

Paths: **SP** = superpowers `skills/`, **OS** = OpenSpec `src/core/`, **SK** = spec-kit, **PW** = playwright-cli `skills/playwright-cli/`, **CD** = chrome-devtools-mcp `src/`.

## 1. Feature table

| Feature | Superpowers | OpenSpec | Spec Kit | Playwright CLI | Chrome DevTools MCP |
|---|---|---|---|---|---|
| Size the task first | Yes, prose: `brainstorming/SKILL.md:17-28` and size table `:243-257`. Even "small" still gets a design doc and an approval | missing | missing (same template for all, `templates/spec-template.md`) | n/a | n/a |
| Limit questions | Ask only if the answer changes the build, `brainstorming/SKILL.md:135-140`; one at a time, no number | One focused question at a time, `templates/workflows/explore.ts:115` | Hard number: 3 markers `templates/commands/specify.md:132`; 5 questions `clarify.md:129-134` | n/a | n/a |
| Give a default with each question | "which you'd pick", `:92-94` | missing | Yes: recommended option first, user can say "yes", `clarify.md:154-171` | n/a | n/a |
| Requirements as checks | Test steps in the plan, `writing-plans/SKILL.md:102-138` | WHEN/THEN scenarios, required by code: `validation/validator.ts:341-343` | Success criteria in the template, coverage table in `analyze.md` | n/a | n/a |
| Edge cases the request only implies | "Review Focus": five likely failures, `writing-plans/SKILL.md:77-87` | missing | "Edge Cases" section in the template | n/a | n/a |
| Proof before "done" | Best rule text: `verification-before-completion/SKILL.md:14-36`. Prose only, nothing enforces it | `templates/workflows/verify-change.ts`: searches the code for "likely" implementation; does not require running it | `implement.md:171-174`: prose; checkboxes ticked by the model itself | n/a | n/a |
| Validation by code | missing | Best: a real parser and validator, `validation/validator.ts:175-569`. It checks the shape of documents, not the product | Checks workflow files, `src/specify_cli/workflows/engine.py:230` | n/a | n/a |
| Catch weakened tests, swallowed errors, hard-coded results | One line for a reviewer subagent, `subagent-driven-development/task-reviewer-prompt.md:150-155` | missing | missing | missing | missing |
| Root cause before fix | `systematic-debugging/SKILL.md:44-212` | missing | missing | n/a | n/a |
| Stop after N tries | 3 fixes, then rethink `systematic-debugging/SKILL.md:191-196`; 5 review rounds `references/fix-loop.md` | missing | 3 checklist rounds `specify.md:200`; `max_iterations` default 10 in code, `workflows/_execution.py:755` | n/a | n/a |
| Works without subagents | Partly: `executing-plans` is native, but ends with a reviewer subagent | Yes | Yes | Yes | Yes |
| Short browser result | n/a | n/a | n/a | Diffs between snapshots `SKILL.md:351-368`, `find` `:50-56`, `--depth` `:383` | Repeated console messages grouped, `formatters/ConsoleFormatter.ts:352-385` |
| Console errors shown without asking | n/a | n/a | n/a | Separate `console` command, `SKILL.md:188-189` | New errors since the last action are added to the response, `McpResponse.ts:310,781,1955` |
| Failed requests | n/a | n/a | n/a | Separate command | `formatters/NetworkFormatter.ts`, drops boilerplate headers `:42-60`, can redact headers |
| Loads itself | SessionStart hook pastes `using-superpowers`, `hooks/session-start` | Skill descriptions | Slash commands the user types | Skill description | MCP tool list |

## 2. Who does it best

- **Sizing:** Superpowers. It is the only one that lets a tiny task skip the process. Its "small" size is still too heavy for us: design doc plus approval.
- **Questions:** Spec Kit. A number and a recommended answer are easy to follow. Superpowers has the better filter ("only if the answer changes what gets built").
- **Requirements as checks:** OpenSpec, because code rejects a requirement with no scenario. But it cannot tell if the product meets it.
- **Proof before done:** Superpowers has the best rule. No project makes it real.
- **Debugging:** Superpowers, the only one.
- **Loop limits:** Spec Kit, because code enforces it. The others only ask.
- **Browser findings:** Chrome DevTools MCP. Errors come to you; you do not have to remember to ask.
- **Browser cost:** Playwright CLI. No tool list, output goes to files.

## 3. Overlaps and conflicts

Overlaps: three ways to write "requirement + example" (SP plan steps, OS scenarios, SK success criteria). Three ways to limit retries. Two ways to turn a page into a text tree.

Conflicts:
- SP blocks all building until a person approves (`brainstorming/SKILL.md:306-317`). SK and OS want documents first. Neither fits "tiny fix, no plan".
- SP says invoke a skill if there is "even a 1% chance" (`using-superpowers/SKILL.md:11`). That is the opposite of low cost.
- SP leans on fresh subagents for honest review. We may not use subagents.
- SK treats tests as optional (`templates/commands/tasks.md:148`), SP makes them mandatory.

## 4. Always-on cost

Measured here on 2026-12-31 with Claude Code 2.1.358 and Haiku: prompt tokens for "Reply with only: ok", minus the same call with nothing loaded (21,250, identical twice). One call each. Only their skill files were loaded, wrapped in an empty plugin. Their hooks and installers were not run.

| Project | Extra tokens | Note |
|---|---|---|
| Superpowers | 2,046 | 841 for skill descriptions, the rest is the intro text its hook adds (I added the same text by flag) |
| OpenSpec | 1,255 | 13 skills |
| Spec Kit | 407 | 9 command files loaded as skills, so an approximation |
| Playwright CLI | 35 | 1 skill; its 17.7 KB body loads only when used |
| Chrome DevTools MCP | 854 | its 8 skills only. The MCP tool list comes on top: not tested |

## 5. What all five miss

1. **Nothing checks for proof by code.** Every "verify before done" is a request to the model. The model can ignore it.
2. **Nothing detects fake finishes** such as deleted, skipped or weakened tests.
3. **Nothing measures size from facts** (lines and files really changed). They ask the model to judge.
4. **Browser tools need the model to drive them** step by step. None gives "open this page and tell me what is broken" in one cheap call.

## 6. Decisions

| Feature | Decision | Reason |
|---|---|---|
| Size first | REWRITE (SP) | Good idea; shrink it to one line and drop design docs and approval |
| Question limit + default | MERGE (SK number and default, SP filter) | Each has the half the other lacks |
| Requirements as checks | REWRITE (OS, SK) | Keep "each check can be run"; drop files, formats and validators |
| Implied edge cases | REWRITE (SP "Review Focus") | Cheap to say, aimed at hidden requirements |
| Proof before done | REWRITE (SP) as a Stop hook | The rule only counts if code enforces it |
| Fake-finish detector | new | Missing everywhere |
| Root cause first | REWRITE (SP) | One line is enough; 9.5 KB is not |
| Retry limit | REWRITE (SK `max_iterations`) | A counter in code cannot be talked around |
| Browser findings | REWRITE (CD grouping and errors-first) | Its code is tied to DevTools internals, so copying brings a large dependency |
| Page trees, screenshots, driving commands | DROP | Large output; a project that needs them can install Playwright CLI next to us |
| Spec, plan and task files | DROP | 690 lines of spec for a nine-line change (outside report) |
| Subagent review | DROP | Not allowed and costly |
| "1% chance" rule | DROP | Forces cost on every task |
