/** Staff search: every word must occur in the name, the e-mail or the address. */
export function searchCustomers(db, text = '') {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return db.customers
    .filter(c => words.every(w => [c.name, c.email, c.address].some(v => v?.toLowerCase().includes(w))))
    .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'de'));
}
