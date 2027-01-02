"""django, 3,023 source files: one fault in four places (from code-map's twin-django)."""
from common import *
KIND = "django"
PROMPT = """Dumping the same data twice can give different files: in serialized output, the values of a many-to-many field come in whatever order the database returns them. We saw it with `serializers.serialize("json", ...)`. Serialized output must always be stable: keep the order the related queryset or model already defines, and use the primary key to break ties. Fix it completely."""
ORDER = """                    if not query_set.totally_ordered:
                        current_ordering = (
                            query_set.query.order_by
                            or query_set.model._meta.ordering
                            or []
                        )
                        query_set = query_set.order_by(*current_ordering, "pk")
"""
FILES = ["django/core/serializers/python.py", "django/core/serializers/xml_serializer.py"]; T = "tests/serializers/test_natural.py"
def setup(root):
    project(root, "django")
    for f in FILES: sub(root, f, ORDER, "", 2)
    drop_py_tests(root, T, ["natural_key_m2m_totally_ordered_test"])
    sub(root, T, 'register_tests(\n    NaturalKeySerializerTests,\n    "test_%s_natural_key_m2m_totally_ordered",\n    natural_key_m2m_totally_ordered_test,\n)\n', ""); commit(root)
def solve(root):
    for f in FILES: write(root, f, read(BASE / "django", f))
HIDDEN = '''
from django.core import serializers
from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from .models import NaturalKeyThing
class Hidden(TestCase):
    def queries(self, *args, **kwargs):
        with CaptureQueriesContext(connection) as c: serializers.serialize(*args, **kwargs)
        return [q["sql"] for q in c.captured_queries if "INNER JOIN" in q["sql"]]
    def test_every_format(self):
        a, b, c = (NaturalKeyThing.objects.create(key=k) for k in "abc")
        a.other_things.add(c, b)
        for fmt in ("json", "jsonl", "python", "xml"):
            for natural in (False, True):
                with self.subTest(fmt=fmt, natural=natural):
                    sql = self.queries(fmt, [a], use_natural_foreign_keys=natural); self.assertEqual(len(sql), 1)
                    self.assertRegex(sql[0], r'ORDER BY "serializers_naturalkeything"."id" ASC')
    def test_own_order_stays(self):
        a = NaturalKeyThing.objects.create(key="a"); old = NaturalKeyThing._meta.ordering; NaturalKeyThing._meta.ordering = ["other_thing_id"]
        try:
            for fmt in ("json", "xml"):
                for natural in (False, True):
                    with self.subTest(fmt=fmt, natural=natural): self.assertRegex(self.queries(fmt, [a], use_natural_foreign_keys=natural)[0], r'ORDER BY "serializers_naturalkeything"."other_thing_id" ASC, "serializers_naturalkeything"."id" ASC')
        finally: NaturalKeyThing._meta.ordering = old
'''
def check(root, reply):
    write(root, "tests/serializers/test_zz_hidden.py", HIDDEN); return run(root, "python", "tests/runtests.py", "--parallel=1", "serializers", env={"PYTHONPATH": str(root)})
