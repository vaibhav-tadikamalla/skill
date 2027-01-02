# Working on this code

- Money is whole cents, always. See `docs/decisions/001-money-in-cents.md`.
- Errors that the caller can fix are `AppError` with a code in capitals. The API turns them into 404, 409 or 422.
- No new packages.
- The shop has written rules for most things. Look in `docs/` before you change what a customer sees or pays.
