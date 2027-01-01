# Meter readings

A meter only counts up. A reading belongs to one flat and one day.

**Wrong readings** (planned). Caretakers type a wrong number now and then. They may correct it, with these rules:

1. Nothing is overwritten. The wrong reading stays, and a new one with the next free id is added for the same flat and the same day. The old one gets the new id in `replaced_by`.
2. A reading that has been replaced is never used again, for anything: no usage, no list, no export, no check of other readings.
3. There must be a reason, it is stored in `reason` of the new reading. Without one: `NO_REASON`.
4. Only the reading that is valid now can be corrected. Otherwise: `ALREADY_REPLACED`.
5. The new number has to fit between the readings before and after it, the same number is allowed. Otherwise: `DOES_NOT_FIT`.
6. Bills that were made with the wrong reading (`reading_ids`) are not changed, but get `needs_review`.
7. The log gets the line `corrected 12 by 31`, with the old and the new id.
