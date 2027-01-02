# todo

    node todo.js add <text>
    node todo.js done <number>
    node todo.js remove <number>
    node todo.js clear          remove all finished items
    node todo.js list

The list is in `todo.json` (or `$TODO_FILE`). Other programs read that file, so it always stays a plain list of `{ "text", "done" }`.

For developers: see `docs/rules.md`.
