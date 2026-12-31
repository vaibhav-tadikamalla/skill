# overlap

`busiest(bookings)` tells how many bookings overlap at the busiest moment, and when that moment starts.

- A booking is `{ from, to }`, in minutes. `to` is not included: a booking that ends at 60 does not overlap one that starts at 60.
- When several moments are equally busy, the earliest one is returned.
- A booking with `to <= from` is ignored.
- No bookings: `{ count: 0, at: null }`.
- Callers reuse their list, so it is never changed.

A hall has up to 200,000 bookings a year. The answer must come in well under a second.
