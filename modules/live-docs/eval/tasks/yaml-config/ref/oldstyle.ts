import { readFileSync } from "node:fs";
import { load } from "js-yaml";

export type Settings = Record<string, unknown>;

export function loadConfig(path: string, env: string): Settings {
  const all = load(readFileSync(path, "utf8")) as Record<string, Settings>;
  if (!Object.hasOwn(all, env)) throw new Error(`Unknown environment: ${env}`);
  return all[env];
}
