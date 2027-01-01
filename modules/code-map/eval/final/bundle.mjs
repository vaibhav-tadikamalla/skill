// Bundles one source file of typeorm so that a check can call it without a database.
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export async function load(file) {
  const out = join(mkdtempSync(join(process.cwd(), 'packages/typeorm/zz-check-')), 'out.cjs')
  const esbuild = fileURLToPath(new URL('../../node_modules/.bin/esbuild', import.meta.url))
  execFileSync(esbuild, [join('packages/typeorm/src', file), '--bundle', '--platform=node', '--packages=external', '--format=cjs', '--log-level=error', `--outfile=${out}`], { stdio: 'pipe' })
  const m = await import(pathToFileURL(out))
  return m.default
}
