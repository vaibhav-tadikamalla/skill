import { restore, sh } from '../../lib.mjs'

restore('tests/auth_tests/test_views.py', 'tests/view_tests/tests/test_i18n.py')
sh('python', 'tests/runtests.py', '--parallel=1', 'auth_tests.test_views', 'view_tests.tests.test_i18n.SetLanguageTests')
