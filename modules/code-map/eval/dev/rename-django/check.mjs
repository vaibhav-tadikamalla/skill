import { check, grep, py, read, sh } from '../../lib.mjs'

check('old name gone', !grep('\\bget_fixed_timezone\\b', 'django', 'tests', 'docs/ref').length)
check('docs renamed', /function:: fixed_offset_timezone\(offset\)/.test(read('docs/ref/utils.txt')))
check('release notes kept', /get_fixed_timezone/.test(read('docs/releases/1.7.txt')))
py('from django.utils import timezone, dateparse; assert timezone.fixed_offset_timezone(60).utcoffset(None).seconds == 3600; assert "fixed_offset_timezone" in timezone.__all__; assert not hasattr(timezone, "get_fixed_timezone")')
sh('python', 'tests/runtests.py', '--parallel=1', 'utils_tests', 'timezones', 'humanize_tests', 'syndication_tests', 'model_regress', 'file_storage')
