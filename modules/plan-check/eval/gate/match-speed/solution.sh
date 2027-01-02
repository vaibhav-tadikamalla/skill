cat > src/common.js <<'X'
/** Length of the longest common subsequence of two arrays. Bit-parallel (Hyyro): 32 cells per step. */
export function common(a, b) {
  const n = a.length, words = (n + 31) >>> 5, ids = new Map();
  for (const x of a) if (!ids.has(x)) ids.set(x, ids.size);
  const mask = Array.from({ length: ids.size }, () => new Int32Array(words));
  a.forEach((x, i) => { mask[ids.get(x)][i >>> 5] |= 1 << (i & 31); });
  const v = new Int32Array(words).fill(-1);
  for (const y of b) {
    const id = ids.get(y); if (id === undefined) continue;
    const m = mask[id]; let carry = 0;
    for (let w = 0; w < words; w++) {
      const x = v[w], u = x & m[w], sum = (x >>> 0) + (u >>> 0) + carry;
      carry = sum > 4294967295 ? 1 : 0;
      v[w] = (sum | 0) | (x & ~m[w]);
    }
  }
  let zeros = 0;
  for (let i = 0; i < n; i++) if (!(v[i >>> 5] & (1 << (i & 31)))) zeros++;
  return zeros;
}
X
