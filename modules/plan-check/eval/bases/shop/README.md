# Backoffice

Orders, invoices and returns for a small mail-order shop. Plain Node, no packages.

- `src/api` is what the staff screens and our partners call. `createApp(db).handle(method, path, body)` answers `{ status, body }`.
- `src/jobs` runs every night.
- Data lives in one JSON file, see `src/lib/store.js`.
- How we work and what the shop has decided is in `docs/`.

Run the tests with `npm test`.
