export type BuildOptions = { service: string; tag: string; push: boolean; cache: boolean };

export function readOptions(argv: string[]): BuildOptions {
  throw new Error("not implemented");
}
