// invoice: { id, dueDate: 'YYYY-MM-DD', status: 'open' | 'paid' | 'disputed', lines: [{ text, cents }] }
export function subtotal(invoice) {
  return invoice.lines.reduce((sum, l) => sum + l.cents, 0);
}

export function isOverdue(invoice, today) {
  return invoice.status !== 'paid' && today > invoice.dueDate;
}

export function totalDue(invoice, today) {
  if (invoice.status === 'paid') return 0;
  return subtotal(invoice);
}
