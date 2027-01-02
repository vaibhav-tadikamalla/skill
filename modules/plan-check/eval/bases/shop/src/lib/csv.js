const cell = v => /[";\n]/.test(String(v ?? '')) ? `"${String(v).replaceAll('"', '""')}"` : String(v ?? '');

export const toCsv = (head, rows) => [head, ...rows].map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';
