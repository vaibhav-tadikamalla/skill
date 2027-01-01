import { plant } from '../../plant.mjs'

const line = pad => `${' '.repeat(pad)}require_https=request.is_secure(),\n`
const i18n = 'django/views/i18n.py'
export const edits = [
  ['django/contrib/auth/views.py', `            allowed_hosts=self.get_success_url_allowed_hosts(request),\n${line(12)}`, '            allowed_hosts=self.get_success_url_allowed_hosts(request),\n'],
  [i18n, `        allowed_hosts={request.get_host()},\n${line(8)}    ):\n        next_url = request.META`, '        allowed_hosts={request.get_host()},\n    ):\n        next_url = request.META'],
  [i18n, `            allowed_hosts={request.get_host()},\n${line(12)}`, '            allowed_hosts={request.get_host()},\n'],
]
export const drop = [
  ['tests/auth_tests/test_views.py', 'def test_security_check_https'], ['tests/auth_tests/test_views.py', 'def test_security_check_https'],
  ['tests/view_tests/tests/test_i18n.py', 'def test_setlang_http_next'],
]
export const solve = dir => { plant(dir, { edits }, true) }
