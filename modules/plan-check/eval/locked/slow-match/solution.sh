cat > src/overlap.js <<'X'
export function busiest(bookings) {
  const ok = bookings.filter(b => b.to > b.from);
  const starts = ok.map(b => b.from).sort((a, b) => a - b), ends = ok.map(b => b.to).sort((a, b) => a - b);
  let best = { count: 0, at: null }, e = 0;
  for (let i = 0; i < starts.length; i++) {
    while (ends[e] <= starts[i]) e++;
    if (starts[i + 1] === starts[i]) continue;
    if (i + 1 - e > best.count) best = { count: i + 1 - e, at: starts[i] };
  }
  return best;
}
X
