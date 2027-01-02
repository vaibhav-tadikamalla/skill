export function solve(cwd, sh) {
  sh('bash', ['-c', "git grep -lw failure_to_exc_info -- scrapy tests | xargs sed -i 's/\\bfailure_to_exc_info\\b/exc_info_from_failure/g'"], { cwd })
}
