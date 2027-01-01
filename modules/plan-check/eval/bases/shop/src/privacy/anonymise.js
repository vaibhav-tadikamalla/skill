import { log } from '../lib/audit.js';

/** Takes the personal fields out of a customer. See docs/privacy.md, rule 2. */
export function anonymise(db, customer) {
  customer.name = null;
  customer.email = null;
  customer.address = null;
  customer.newsletter = false;
  customer.anonymisedAt = db.now();
  log(db, 'customer.anonymised', customer.id);
}
