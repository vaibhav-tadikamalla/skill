const money = cents => (cents / 100).toFixed(2);

export function receipt(cart) {
  const sum = cart.items.reduce((s, i) => s + i.cents * i.qty, 0);
  return [
    ...cart.items.map(i => `${i.qty} x ${i.name}  ${money(i.cents * i.qty)}`),
    `TOTAL  ${money(sum)}`,
  ].join('\n');
}
