/** Rounds n/d half up, for amounts that are not negative. */
export const roundHalfUp = (n, d = 1) => Math.floor((2 * n + d) / (2 * d));

export const percentOf = (cents, percent) => roundHalfUp(cents * percent, 100);

export const euro = cents => `${cents < 0 ? '-' : ''}${Math.floor(Math.abs(cents) / 100)}.${String(Math.abs(cents) % 100).padStart(2, '0')} EUR`;

export const sum = list => list.reduce((a, b) => a + b, 0);
