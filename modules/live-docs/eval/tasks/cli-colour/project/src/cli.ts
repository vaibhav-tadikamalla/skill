export interface Args {
  file: string;
  lines: number;
  color: boolean;
}

export function parseArgs(argv: string[]): Args {
  throw new Error("not implemented");
}
