export function split(cents, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map(w => Math.round((cents * w) / sum));
}
