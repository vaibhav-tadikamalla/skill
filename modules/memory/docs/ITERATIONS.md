# Iterations

| Round | Change | Why | Result | Kept? | Lesson |
|---|---|---|---|---|---|
| 0 | First version: ask for a `Memory:` line after a correction, show notes by shared words | Smallest thing that works from start to end | One real try, not a measurement: saved, shown in the next chat, followed. Built-in memory saved nothing in that chat | yes | Two messages sent at once are merged into one turn, so the runner must wait for each reply |
| 1 | None: first measured round, 32 chats, Haiku | Get the baseline | Repeated mistakes: built-in 6/6, module 5/6. No clear difference | - | Built-in memory was on, and saved nothing from corrections made in the middle of work. Module: 2 notes never written, 2 written but not shown, 1 strict check |
| 2 | Ask for notes once per chat, at the first follow-up message, and say that only the last lines are read | Claude forgot the line after tool calls; patterns missed "Since yesterday ..." | Module 7/12. Lessons written: 15 of 16, before 6 of 8 | yes | Corrections come in follow-ups, so position in the chat beats word patterns. All shown notes were followed: finding is now the weak part |
| 3 | The writer states the rule widely and gives its scope; "any change" is always shown | 6 of 7 failures had a note that was not shown | Module 2/12. The unrelated note stayed unloaded, 2 of 2 | yes | Let the model that writes the note decide where it matters. No embeddings needed |
