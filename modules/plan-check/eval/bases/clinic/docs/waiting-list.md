# Waiting list

When a slot becomes free, `offer()` picks one patient.

1. Only patients who can come at that time: `mornings`, `afternoons` or `any`. Morning is before 12:00.
2. Urgent patients first.
3. Then whoever has waited longest, counted from the day they asked (`asked_on`).
4. If two asked on the same day, the lower entry number goes first.
5. Saying no costs nothing: the patient keeps the place. But nobody is offered the same slot twice.
6. Entries with `done` are finished.
