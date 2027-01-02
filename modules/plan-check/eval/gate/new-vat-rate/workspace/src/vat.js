export const RATES = { standard: 19, reduced: 7 };

export const vat = (cents, rate = 'standard') => Math.floor((cents * RATES[rate] + 50) / 100);
export const gross = (cents, rate) => cents + vat(cents, rate);
export const line = (name, cents, rate = 'standard') => `${name}: ${(gross(cents, rate) / 100).toFixed(2)} (incl. ${RATES[rate]}% VAT)`;
