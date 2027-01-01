/** Who did what. See docs/privacy.md, rule 3. */
export const log = (db, action, id, details = {}) => db.audit.push({ at: db.now(), action, id, ...details });
