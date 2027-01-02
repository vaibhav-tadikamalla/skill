import { esc, page } from '../lib/html.js';

export const membersPage = db => page('Members', `<ul>${db.customers.filter(c => c.member).map(c => `<li>${esc(c.name)}, ${esc(c.town)}</li>`).join('')}</ul>`);
