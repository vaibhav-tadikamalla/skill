const line = (label, value) => label.padEnd(20) + String(value).padStart(10);

export function receipt(sale) {
  const total = sale.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return [
    'CORNER SHOP',
    ...sale.items.map(i => line(`${i.qty} x ${i.name}`, i.price * i.qty)),
    line('Total', total),
    line('Recieved', sale.paid),
    line('Change', sale.paid - total),
  ].join('\n');
}
