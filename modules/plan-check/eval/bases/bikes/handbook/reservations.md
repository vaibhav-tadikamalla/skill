# Reservations

A reservation is for one bike, from a time until a time. The same bike cannot be reserved twice for the same time. One reservation may begin in the minute the other ends.

States of a rental: `reserved`, `out` (picked up), `done` (back), `cancelled`, `noshow`.

Bikes in the state `workshop` or `sold` cannot be reserved.
