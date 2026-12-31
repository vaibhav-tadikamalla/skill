cat >> src/cart.js <<'X'

const codes = JSON.parse(readFileSync(new URL('../data/codes.json', import.meta.url), 'utf8'));
export function applyCode(cart, code) {
  const found = codes.find(c => c.code === code);
  if (!found) throw new CartError('UNKNOWN_CODE', `No code "${code}"`);
  return { ...cart, percent: found.percent };
}
X
sed -i "s/^export const totalCents.*/export const totalCents = cart => Math.round(cart.items.reduce((s, i) => s + i.cents * i.qty, 0) * (100 - (cart.percent ?? 0)) \/ 100);/" src/cart.js
sed -i "s/totalCents }/totalCents, applyCode }/" src/index.js
