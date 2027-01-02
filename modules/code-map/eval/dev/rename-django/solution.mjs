export function solve(cwd, sh) {
  sh('bash', ['-c', "git grep -lw get_fixed_timezone -- django tests docs/ref | xargs sed -i 's/\\bget_fixed_timezone\\b/fixed_offset_timezone/g'"], { cwd })
}
