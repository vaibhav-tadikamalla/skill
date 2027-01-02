const money = c => `${c < 0 ? '-' : ''}${Math.floor(Math.abs(c) / 100)}.${String(Math.abs(c) % 100).padStart(2, '0')}`;

/** Entries by date; entries of the same day stay in the order they were booked. */
export function statement(account) {
  const entries = [...account.entries].sort((a, b) => (a.date + a.text).localeCompare(b.date + b.text));
  let balance = account.start;
  const out = [`Account ${account.id}`, `Start ${money(balance)}`];
  for (const e of entries) {
    balance += e.cents;
    out.push(`${e.date}  ${e.text.slice(0, 18).padEnd(18)} ${money(e.cents).padStart(10)} ${money(balance).padStart(10)}`);
  }
  const fees = entries.filter(e => e.fee).reduce((s, e) => s + e.cents, 0);
  if (fees) out.push(`Fees ${money(fees)}`);
  out.push(`End ${money(balance)}`);
  return out.join('\n') + '\n';
}
