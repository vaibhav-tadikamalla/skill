export function busiest(bookings) {
  let best = { count: 0, at: null };
  for (const b of bookings) {
    if (b.to <= b.from) continue;
    let count = 0;
    for (const other of bookings) {
      if (other.from <= b.from && b.from < other.to) count++;
    }
    if (count > best.count || (count === best.count && b.from < best.at)) best = { count, at: b.from };
  }
  return best;
}
