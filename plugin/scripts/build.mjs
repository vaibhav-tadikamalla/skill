// Bundles src/ into dist/ and copies the parser files next to it, so installing needs no build step.
import { build } from 'esbuild'
import { copyFileSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = join(root, 'dist')
rmSync(out, { recursive: true, force: true })
mkdirSync(out)
await build({
  entryPoints: [join(root, 'src/main.ts')],
  outfile: join(out, 'thrifty.mjs'),
  bundle: true, platform: 'node', format: 'esm', target: 'node22', minify: false, legalComments: 'inline',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
})
await build({ entryPoints: [join(root, 'src/webcheck.ts')], outfile: join(out, 'webcheck.js'), bundle: true, platform: 'node', format: 'esm', target: 'node22' })
const mod = join(root, 'node_modules')
copyFileSync(join(mod, 'web-tree-sitter/tree-sitter.wasm'), join(out, 'tree-sitter.wasm'))
for (const l of ['javascript', 'typescript', 'tsx', 'python'])
  copyFileSync(join(mod, `tree-sitter-wasms/out/tree-sitter-${l}.wasm`), join(out, `tree-sitter-${l}.wasm`))
