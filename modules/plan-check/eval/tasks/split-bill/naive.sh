cat > src/split.js <<'X'
export function split(cents, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const out = weights.map(w => Math.trunc((cents * w) / sum));
  let left = cents - out.reduce((a, b) => a + b, 0);
  const i = weights.indexOf(Math.max(...weights));
  out[i] += left;
  return out;
}
X
