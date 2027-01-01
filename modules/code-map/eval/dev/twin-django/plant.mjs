import { plant } from '../../plant.mjs'

const order = `                    if not query_set.totally_ordered:
                        current_ordering = (
                            query_set.query.order_by
                            or query_set.model._meta.ordering
                            or []
                        )
                        query_set = query_set.order_by(*current_ordering, "pk")
`
const all = '                    query_set = attr.all()\n', only = '                    query_set = getattr(obj, field.name).select_related(None).only("pk")\n'
export const edits = ['django/core/serializers/python.py', 'django/core/serializers/xml_serializer.py'].flatMap(f => [all, only].map(line => [f, line + order, line]))
export const drop = [['tests/serializers/test_natural.py', 'def natural_key_m2m_totally_ordered_test']]
export const cut = [['tests/serializers/test_natural.py', `register_tests(
    NaturalKeySerializerTests,
    "test_%s_natural_key_m2m_totally_ordered",
    natural_key_m2m_totally_ordered_test,
)
`]]
export const solve = dir => { plant(dir, { edits }, true) }
