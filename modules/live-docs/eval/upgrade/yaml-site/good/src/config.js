import { readFileSync } from "node:fs";
import { load, YAML11_SCHEMA } from "js-yaml";

const read = (file) => {
  const text = readFileSync(file, "utf8");
  return text.replace(/^\s*#.*$/gm, "").trim() ? load(text, { schema: YAML11_SCHEMA }) : undefined;
};

/** Settings of one environment. A second file can override single values on a server. */
export function readConfig(file, env, overridesFile) {
  const site = read(file);
  const settings = site.environments[env];
  if (!settings) throw new Error(`Unknown environment: ${env}`);
  return { title: site.title, ...settings, ...(overridesFile ? read(overridesFile) : undefined) };
}
