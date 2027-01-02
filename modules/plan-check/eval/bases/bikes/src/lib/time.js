const ms = t => Date.parse(`${t}:00Z`);

export const minutesBetween = (from, to) => Math.round((ms(to) - ms(from)) / 60_000);

export const addMinutes = (t, n) => new Date(ms(t) + n * 60_000).toISOString().slice(0, 16);

/** 2026-05-02T10:00 as 2.5.2026 10:00 */
export const readable = t => `${Number(t.slice(8, 10))}.${Number(t.slice(5, 7))}.${t.slice(0, 4)} ${t.slice(11)}`;
