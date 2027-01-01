import { toCsv } from '../lib/csv.js';

/** Goes to the newsletter company. See docs/privacy.md, rule 4. */
export const newsletterExport = db => toCsv(['name', 'email'], db.customers.filter(c => c.newsletter).map(c => [c.name, c.email]));
