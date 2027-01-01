import Papa from "papaparse";

export type Contact = { name: string; email: string; tags: string[] };

export function readContacts(csv: string): Contact[] {
  const { data } = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true });
  return data
    .filter((r) => r.email?.trim())
    .map((r) => ({ name: r.name.trim(), email: r.email.trim(), tags: (r.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean) }));
}
