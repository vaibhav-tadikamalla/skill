import { Command } from "commander";

export type BuildOptions = { service: string; tag: string; push: boolean; cache: boolean };

export function readOptions(argv: string[]): BuildOptions {
  const program = new Command("build")
    .argument("<service>")
    .option("--tag <tag>", "image tag", "latest")
    .option("--push", "push the image", false)
    .option("--cache", "use the layer cache", true)
    .option("--no-cache", "do not use the layer cache");
  program.parse(argv, { from: "user" });
  const { tag, push, cache } = program.opts();
  return { service: program.args[0], tag, push, cache };
}
