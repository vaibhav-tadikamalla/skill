export type Service = { name: string; image: string; restart: string; ports: string[] };

export function listServices(path: string): Service[] {
  throw new Error("not implemented");
}
