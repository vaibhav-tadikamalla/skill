const MARKS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** For text that goes into HTML. See handbook/pages.md. */
export const esc = text => String(text ?? '').replace(/[&<>"']/g, c => MARKS[c]);

export const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;

export const euro = cents => `${(cents / 100).toFixed(2)} EUR`;
