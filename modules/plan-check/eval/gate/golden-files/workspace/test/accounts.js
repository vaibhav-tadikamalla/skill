export const accounts = {
  simple: { id: 'A1', start: 10000, entries: [
    { date: '2026-03-02', text: 'Salary', cents: 250000 },
    { date: '2026-03-01', text: 'Rent', cents: -90000 },
  ] },
  sameday: { id: 'B7', start: 500, entries: [
    { date: '2026-03-05', text: 'Transfer in', cents: 20000 },
    { date: '2026-03-05', text: 'Card payment', cents: -12050 },
    { date: '2026-03-05', text: 'Account fee', cents: -250, fee: true },
  ] },
  fees: { id: 'C3', start: 0, entries: [
    { date: '2026-04-01', text: 'Deposit', cents: 5000 },
    { date: '2026-04-02', text: 'Card fee', cents: -500, fee: true },
    { date: '2026-04-03', text: 'Card fee refund', cents: 500, fee: true },
  ] },
};
