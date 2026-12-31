export function solve(cwd, sh) {
  sh('bash', ['-c', `sed -i 's/string\\[\\] | null => {/string[] => {/; s/return null/return [path]/' src/router/utils.ts
    sed -i -E 's/(checkOptionalParameter\\(path\\)) \\|\\| \\[path\\]/\\1/' src/router/*/router.ts
    sed -i -E "s/checkOptionalParameter\\(('[^']*')\\)\\)\\.toBeNull\\(\\)/checkOptionalParameter(\\1)).toEqual([\\1])/" src/router/utils.test.ts`], { cwd })
}
