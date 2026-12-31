import { readFileSync } from "node:fs";
import { load } from "js-yaml";

const { plans } = load(readFileSync(new URL("../config/plans.yml", import.meta.url), "utf8")) as any;

export function canUpload(plan: string, bytes: number): boolean {
  if (!Object.hasOwn(plans, plan)) throw new Error(`Unknown plan: ${plan}`);
  return bytes <= Number(String(plans[plan].max_upload).replaceAll("_", ""));
}
