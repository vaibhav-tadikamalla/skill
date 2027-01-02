import { sh, write } from '../../lib.mjs'

write('tests/serializers/test_zz_hidden.py', `
from django.core import serializers
from django.db import connection, models
from django.test import TestCase
from django.test.utils import CaptureQueriesContext, isolate_apps
from .models import Article, Author, Category, NaturalKeyThing

class Hidden(TestCase):
    def queries(self, *args, **kwargs):
        with CaptureQueriesContext(connection, ) as c:
            serializers.serialize(*args, **kwargs)
        return [q["sql"] for q in c.captured_queries if "INNER JOIN" in q["sql"]]

    def test_every_format(self):
        a, b, c = (NaturalKeyThing.objects.create(key=k) for k in "abc")
        a.other_things.add(c, b)
        for fmt in ("json", "jsonl", "python", "xml"):
            for natural in (False, True):
                with self.subTest(fmt=fmt, natural=natural):
                    sql = self.queries(fmt, [a], use_natural_foreign_keys=natural)
                    self.assertEqual(len(sql), 1)
                    self.assertRegex(sql[0], r'ORDER BY "serializers_naturalkeything"."id" ASC')

    def test_own_order_stays(self):
        a = NaturalKeyThing.objects.create(key="a")
        old = NaturalKeyThing._meta.ordering
        NaturalKeyThing._meta.ordering = ["other_thing_id"]
        try:
            for fmt in ("json", "xml"):
                for natural in (False, True):
                    with self.subTest(fmt=fmt, natural=natural):
                        sql = self.queries(fmt, [a], use_natural_foreign_keys=natural)
                        self.assertRegex(sql[0], r'ORDER BY "serializers_naturalkeything"."other_thing_id" ASC, "serializers_naturalkeything"."id" ASC')
        finally:
            NaturalKeyThing._meta.ordering = old
`)
sh('python', 'tests/runtests.py', '--parallel=1', 'serializers')
