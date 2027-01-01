import Papa from "papaparse";

export type Contact = { name: string; email: string; tags: string[] };

export function readContacts(csv: string): Contact[] {
  // Wrong on purpose: no tags gives [""] and people without an email stay in.
  const { data } = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true });
  return data.map((r) => ({ name: r.name, email: r.email, tags: r.tags.split(",") }));
}
