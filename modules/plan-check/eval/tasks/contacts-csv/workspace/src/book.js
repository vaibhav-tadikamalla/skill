import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = () => process.env.CONTACTS_FILE || new URL('../contacts.json', import.meta.url);

export const all = () => (existsSync(file()) ? JSON.parse(readFileSync(file(), 'utf8')) : []);
export const save = contacts => writeFileSync(file(), JSON.stringify(contacts, null, 2) + '\n');

export function add(contacts, contact) {
  if (!contact.name || !contact.email) throw new Error('name and email are required');
  if (contacts.some(c => c.email.toLowerCase() === contact.email.toLowerCase())) throw new Error(`${contact.email} is already in the book`);
  return [...contacts, { phone: '', notes: '', ...contact }];
}
