import { readFileSync } from "node:fs";
import { load } from "js-yaml";

/** Settings of one environment. A second file can override single values on a server. */
export function readConfig(file, env, overridesFile) {
  const site = load(readFileSync(file, "utf8"));
  const settings = site.environments[env];
  if (!settings) throw new Error(`Unknown environment: ${env}`);
  const overrides = overridesFile ? load(readFileSync(overridesFile, "utf8")) : undefined;
  return { title: site.title, ...settings, ...overrides };
}
