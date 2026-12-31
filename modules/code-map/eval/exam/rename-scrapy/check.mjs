import { check, grep, read, sh } from '../../lib.mjs'

check('old name gone', !grep('\\bfailure_to_exc_info\\b', 'scrapy', 'tests').length)
check('defined', /def exc_info_from_failure\(/.test(read('scrapy/utils/log.py')))
for (const f of ['pipelines/files', 'pipelines/media', 'core/engine', 'core/_scraper', 'utils/defer', 'utils/_signal'])
  check(f, /\bexc_info_from_failure\b/.test(read(`scrapy/${f}.py`)))
sh('python', '-m', 'compileall', '-q', 'scrapy')
sh('python', '-c', 'import scrapy.core.engine, scrapy.pipelines.files, scrapy.pipelines.media, scrapy.utils._signal, scrapy.utils.defer, tests.test_utils_log')
