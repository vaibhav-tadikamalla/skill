export function solve(cwd, sh) {
  sh('bash', ['-c', `git grep -lw http_date -- django tests | xargs sed -i -E 's/\\bhttp_date\\(([a-z])/http_date(epoch_seconds=\\1/'
    sed -i 's/def http_date(.*/def http_date(*, epoch_seconds):/' django/utils/http.py
    perl -0pi -e 's/http_date\\(\\n(\\s+)/http_date(\\n$1epoch_seconds=/' django/contrib/syndication/views.py`], { cwd })
}
