import { readFileSync } from "node:fs";
import { load, CORE_SCHEMA, mergeTag } from "js-yaml";

export type Service = { name: string; image: string; restart: string; ports: string[] };

export function listServices(path: string): Service[] {
  const doc = load(readFileSync(path, "utf8"), { schema: CORE_SCHEMA.withTags(mergeTag) }) as any;
  return Object.entries<any>(doc.services)
    .map(([name, s]) => ({ name, image: s.image, restart: s.restart, ports: s.ports ?? [] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
