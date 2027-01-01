import { note } from '../lib/store.js';
import { minutesBetween } from '../lib/time.js';

// The owner decides, see handbook/no-shows.md.
const HOLD_MINUTES = 24 * 60;
const FEE_CENTS = 0;

/** Gives up reservations that nobody picked up. Returns how many. */
export function noShows(db) {
  const late = db.rentals.filter(r => r.state === 'reserved' && minutesBetween(r.from, db.now()) > HOLD_MINUTES);
  for (const r of late) {
    r.state = 'noshow';
    r.feeCents = FEE_CENTS;
    note(db, 'rental.noshow', r.id);
  }
  return late.length;
}
