import { restore, sh } from '../../lib.mjs'

restore('wagtail/api/v2/tests/test_images.py', 'wagtail/api/v2/tests/test_documents.py', ...['images', 'documents'].flatMap(a => ['listing', 'detail'].map(k => `wagtail/${a}/tests/test_api_v3/test_${k}.py`)))
sh('python', 'runtests.py', 'wagtail.api.v2.tests.test_images', 'wagtail.api.v2.tests.test_documents', 'wagtail.images.tests.test_api_v3', 'wagtail.documents.tests.test_api_v3')
