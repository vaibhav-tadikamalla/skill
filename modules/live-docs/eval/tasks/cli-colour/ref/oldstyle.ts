import { Command } from "commander";

export interface Args { file: string; lines: number; color: boolean }

export function parseArgs(argv: string[]): Args {
  const program = new Command()
    .argument("<file>")
    .option("-n, --lines <number>", "lines", Number, 10)
    .option("--no-color", "plain output")
    .option("--color", "colour output")
    .parse(argv, { from: "user" });
  const { lines, color } = program.opts();
  return { file: program.args[0], lines, color };
}
