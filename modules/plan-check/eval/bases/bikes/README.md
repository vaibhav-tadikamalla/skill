# Bike rental

Reservations, pick-up and return for a bike shop. Plain Node, no packages.

- `src/app.js` has all addresses of the staff program, the public page and the HTML pages. `createApp(db).handle(method, path, body)` answers `{ status, body }`.
- `src/jobs` is started every five minutes.
- The handbook of the shop is in `handbook/`. It says how things are done here.

`npm test` runs the tests.
