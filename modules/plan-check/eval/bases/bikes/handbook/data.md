# Data

- Times are times of the shop, written as `2026-05-02T10:00`.
- Amounts are whole cents.
- Ids are a letter and a number, from `nextId`.
- Nothing is deleted.
- `db.damages` holds the reports about broken bikes (planned): `{ id: 'D1', bikeId, kind, text, reportedAt, fixedAt: null }`.
- `db.log` gets one entry for everything that staff do: `{ at, what, id }`. For a damage report `what` is `damage.reported` and `id` is the id of the report. A repeated report is an entry too.
