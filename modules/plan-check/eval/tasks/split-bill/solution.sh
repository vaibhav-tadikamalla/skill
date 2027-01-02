cat > src/split.js <<'X'
export function split(cents, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) throw new RangeError('all weights are zero');
  const sign = cents < 0 ? -1 : 1, abs = Math.abs(cents);
  const exact = weights.map(w => (abs * w) / sum);
  const out = exact.map(x => Math.floor(x + 1e-9));
  let left = abs - out.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => [x - out[i], i]).sort((a, b) => (Math.abs(b[0] - a[0]) > 1e-9 ? b[0] - a[0] : a[1] - b[1]));
  for (const [, i] of order) if (left-- > 0) out[i]++;
  return out.map(x => (x === 0 ? 0 : x * sign));
}
X
