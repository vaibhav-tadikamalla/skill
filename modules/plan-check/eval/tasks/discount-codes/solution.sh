cat >> src/cart.js <<'X'

const codes = JSON.parse(readFileSync(new URL('../data/codes.json', import.meta.url), 'utf8'));
export function applyCode(cart, code) {
  const found = codes.find(c => c.code === code);
  if (!found) throw new CartError('UNKNOWN_CODE', `No code "${code}"`);
  if (found.expires && now().toISOString().slice(0, 10) > found.expires) throw new CartError('CODE_EXPIRED', 'expired');
  if (found.minCents && sum(cart) < found.minCents) throw new CartError('BELOW_MINIMUM', 'spend more');
  return { ...cart, discount: { code: found.code, percent: found.percent, minCents: found.minCents ?? 0 } };
}
X
sed -i "s/^export const totalCents.*/const sum = cart => cart.items.reduce((s, i) => s + i.cents * i.qty, 0);\nexport const totalCents = cart => { const s = sum(cart), d = cart.discount; return d \&\& s >= d.minCents ? Math.floor((s * (100 - d.percent) + 50) \/ 100) : s; };/; s/^import { CartError.*/&\nimport { now } from '.\/clock.js';/" src/cart.js
sed -i "s/  const sum = .*/  const sum = totalCents(cart);/; 1i import { totalCents } from './cart.js';" src/receipt.js
sed -i "s/totalCents: total/totalCents: totalCents(cart)/; 1i import { totalCents } from './cart.js';" src/export.js
sed -i "s/totalCents }/totalCents, applyCode }/" src/index.js
echo '- `applyCode(cart, code)` - returns a new cart with the discount' >> README.md
