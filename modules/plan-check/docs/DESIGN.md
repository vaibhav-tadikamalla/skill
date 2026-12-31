# Design of plan-check

**User's problem:** Claude says "done" when it is not: a requirement was missed, nothing was run, or a test was bent until it passed. Big planning tools add cost to every task and still do not check.

## Three approaches

| | A. Short brief only | B. Brief + finish gate (chosen) | C. Contract tools |
|---|---|---|---|
| How | ~150 tokens of rules at session start | A, plus one Stop hook that reads what really happened and speaks only when something is wrong | MCP tools `plan` and `done`; `done` refuses without proof per check |
| Always-on | very low | very low | tool list in every chat, plus extra turns for each call |
| Enforced? | no | yes, by code, after the fact | yes, but only if Claude calls the tool |
| Risk | ignored | false alarms annoy the user | paperwork on small tasks; Claude writes easy checks for itself |

A is the simplest thing that could work, so B is built on top of it and the two parts can be switched off separately. C is the reserve if B fails.

**What would prove B wrong:** (1) A alone finishes as many tasks as B: then delete the gate. (2) Plain Claude finishes as many as B: then the module does not help. (3) The gate stops good work in more than 1 of 10 clean runs. (4) Cost rises more than 10%.

**Outcome after round 7:** point (1) came true on my tasks. The gate is now off by default (`PLAN_CHECK=full` turns it on), so the default is approach A plus the page check. No task tempts Claude to fake a finish, so its value there is not tested.

## How it works

1. **SessionStart hook** adds the brief:
   - *Size:* tiny fix, just do it. Medium, a few lines. Large, one page at most.
   - *Questions:* only if a wrong guess changes the result and the project does not answer it; at most three, each with a suggested default.
   - *Checks:* before coding, list what must be true, including what the request only implies. Prove each by running something.
   - *Bugs:* find the cause first; look for the same fault elsewhere.
   - *Web pages:* the command for the page check.
2. **Stop hook** ("the gate"). When Claude wants to finish it reads the session log and looks at this request only:
   - code changed, but nothing was run after the last change;
   - the last test run failed and the answer does not say so;
   - a test was deleted, skipped, or lost assertions;
   - new code swallows an error, or returns a fixed answer copied from a test.
   If it finds something, Claude gets a few lines and continues. If nothing is found, it is silent and costs nothing. Size comes from facts: a change with no code in it is never stopped.
3. **Page check** (`dist/webcheck.js`), one command: opens a local page in the Chrome already on the laptop, at desktop and phone width, clicks the buttons, and prints a short list: script errors, failed requests, broken images, dead links, sideways scrolling, unlabelled fields. No page dump, no screenshot. It talks to Chrome with Node's own WebSocket, so there is nothing to install.

## Safety rules

- **Never blocks the user's work.** Every hook catches all errors and exits 0 with no output. Each has a short time limit.
- **Never loops.** The gate speaks at most twice per request. After that it lets Claude stop and shows the user what is still open. State is a counter in the temp folder.
- **Reads only.** The gate never runs project code: a hostile repository must not gain a way to run things.
- **Findings carry file names and rule names, not file contents,** so text in a hostile file cannot speak through the gate. Page text from the browser is cut short and marked as page output.
- **Page check is for local pages.** It clicks only on localhost or local files. Clicking on a live site could buy or delete something.
- **Off switch:** `PLAN_CHECK=off`, or disable the plugin.

## Not built, on purpose

Plan files, spec formats, a database, an MCP server, subagents. Each needs a measured reason to come in.
